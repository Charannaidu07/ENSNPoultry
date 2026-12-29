"""Idempotent live-rate ingestion engine.

Guarantees:
- Preserves distinct observations from DIFFERENT sources (never overwrites conflicts).
- Detects and records every intraday revision separately in rate_history.
- Prevents duplicate rows when the same source repeats an unchanged rate.
- Tracks source health metrics, consecutive failures, and triggers admin alerts.
- Uses exact Decimal monetary values and Asia/Kolkata dates.
"""
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Dict, List
from sqlalchemy.orm import Session

from config import IST, settings
from models import DailyRate, DataSource, Product, RateHistory, ScraperLog
from notifications.alert_engine import create_notification_once, evaluate_price_alerts
from scrapers.base_scraper import ScrapeResult
from services.market_resolver import resolve_or_create_market
from validation.rate_validator import validate_rate_candidate


def ingest_scrape_result(db: Session, res: ScrapeResult) -> Dict:
    src = db.query(DataSource).filter(DataSource.slug == res.source_slug).first()
    now_utc = datetime.utcnow()
    saved = 0
    updated = 0
    skipped_dup = 0
    flagged = 0
    new_rate_notifs = 0

    if src:
        src.last_attempt_at = now_utc
        src.next_run_at = now_utc + timedelta(minutes=src.collection_interval_minutes or 15)

    if res.status == "failed":
        if src:
            src.consecutive_failures = (src.consecutive_failures or 0) + 1
            src.last_error = res.error_message
            if src.consecutive_failures >= settings.SOURCE_FAILURE_ALERT_THRESHOLD:
                create_notification_once(
                    db=db,
                    category="source_health",
                    title=f"Source Failure Alert: {src.name}",
                    body=(
                        f"Failed {src.consecutive_failures} consecutive times. "
                        f"Last error: {(res.error_message or '')[:200]}"
                    ),
                    dedupe_key=f"source_fail:{src.slug}:{now_utc.strftime('%Y-%m-%d-%H')}",
                    payload={"source_slug": src.slug, "failures": src.consecutive_failures},
                )
                src.alert_sent_at = now_utc
        db.add(ScraperLog(
            source_id=src.id if src else None,
            job_name=res.source_slug,
            status="failed",
            records_fetched=0,
            error_message=res.error_message,
            duration_ms=res.duration_ms,
            started_at=now_utc,
            finished_at=datetime.utcnow(),
        ))
        db.commit()
        return {
            "source": res.source_slug,
            "status": "failed",
            "fetched": 0,
            "saved": 0,
            "updated": 0,
            "skipped_dup": 0,
            "flagged": 0,
            "error": res.error_message,
        }

    # Cache products by slug
    prod_map = {p.slug: p for p in db.query(Product).all()}
    today_ist = datetime.now(IST).date()

    for item in res.rates:
        prod = prod_map.get(item.product_slug)
        if not prod:
            continue
        market = resolve_or_create_market(db, item.market_name, item.state_name, discovered_from=res.source_slug)

        # Previous published rate for this market/product (strictly earlier date)
        prev_row = (
            db.query(DailyRate)
            .filter(
                DailyRate.market_id == market.id,
                DailyRate.product_id == prod.id,
                DailyRate.effective_date < item.effective_date,
            )
            .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
            .first()
        )

        # Check another source on the same date to detect conflicts
        other_src_row = (
            db.query(DailyRate)
            .filter(
                DailyRate.market_id == market.id,
                DailyRate.product_id == prod.id,
                DailyRate.effective_date == item.effective_date,
                DailyRate.source_id != (src.id if src else -1),
            )
            .first()
        )

        v_status, flag_reason = validate_rate_candidate(
            rate_value=item.rate_value,
            unit=item.unit,
            effective_date=item.effective_date,
            existing_same_day_rate=other_src_row.rate_value if other_src_row else None,
            previous_day_rate=prev_row.rate_value if prev_row else None,
            is_authorised_source=(item.verification_status == "verified"),
            source_channel=src.source_type if src else "html_scraper",
        )
        if v_status in ("conflicting", "flagged"):
            flagged += 1

        # Exact same source + market + product + date + rate_type check (idempotency!)
        existing = (
            db.query(DailyRate)
            .filter(
                DailyRate.market_id == market.id,
                DailyRate.product_id == prod.id,
                DailyRate.source_id == (src.id if src else None),
                DailyRate.effective_date == item.effective_date,
                DailyRate.rate_type == item.rate_type,
            )
            .first()
        )

        if existing:
            if Decimal(str(existing.rate_value)) == item.rate_value:
                # Duplicate unchanged observation — refresh collected_at only, never duplicate history!
                existing.collected_at = now_utc
                skipped_dup += 1
                continue
            # Intraday revision! Keep opening_rate and append new revision row in rate_history
            old_val = existing.rate_value
            existing.revision_number = (existing.revision_number or 1) + 1
            existing.rate_value = item.rate_value
            existing.source_reported_change = item.source_reported_change
            existing.verification_status = v_status
            existing.flag_reason = flag_reason
            existing.collected_at = now_utc
            existing.updated_at = now_utc
            existing.raw_payload = item.raw_payload
            db.add(RateHistory(
                daily_rate_id=existing.id,
                market_id=market.id,
                product_id=prod.id,
                source_id=src.id if src else None,
                effective_date=item.effective_date,
                rate_value=item.rate_value,
                previous_rate=old_val,
                unit=item.unit,
                revision_number=existing.revision_number,
                change_reason=f"intraday revision from {res.source_slug}",
                source_label=item.source_label,
                source_url=item.source_url,
                source_record_ref=item.source_record_ref,
                verification_status=v_status,
                published_at=item.published_at,
                recorded_at=now_utc,
            ))
            updated += 1
            if item.effective_date == today_ist and market.priority == 1:
                create_notification_once(
                    db=db,
                    category="revision",
                    title=f"Rate Revised: {market.name} {prod.name}",
                    body=f"Updated from ₹{old_val} to ₹{item.rate_value} {item.unit} ({item.source_label})",
                    dedupe_key=f"rev:{existing.id}:r{existing.revision_number}",
                    market_slug=market.slug,
                    payload={"market": market.slug, "product": prod.slug, "rate": str(item.rate_value)},
                )
                new_rate_notifs += 1
        else:
            dr = DailyRate(
                market_id=market.id,
                product_id=prod.id,
                source_id=src.id if src else None,
                effective_date=item.effective_date,
                rate_value=item.rate_value,
                opening_rate=item.rate_value,
                previous_rate=prev_row.rate_value if prev_row else None,
                source_reported_change=item.source_reported_change,
                currency="INR",
                unit=item.unit,
                rate_type=item.rate_type,
                verification_status=v_status,
                source_label=item.source_label,
                source_url=item.source_url,
                source_record_ref=item.source_record_ref,
                revision_number=1,
                published_at=item.published_at,
                collected_at=now_utc,
                updated_at=now_utc,
                flag_reason=flag_reason,
                raw_payload=item.raw_payload,
            )
            db.add(dr)
            db.flush()
            db.add(RateHistory(
                daily_rate_id=dr.id,
                market_id=market.id,
                product_id=prod.id,
                source_id=src.id if src else None,
                effective_date=item.effective_date,
                rate_value=item.rate_value,
                previous_rate=prev_row.rate_value if prev_row else None,
                unit=item.unit,
                revision_number=1,
                change_reason="initial collection",
                source_label=item.source_label,
                source_url=item.source_url,
                source_record_ref=item.source_record_ref,
                verification_status=v_status,
                published_at=item.published_at,
                recorded_at=now_utc,
            ))
            saved += 1

    if src and res.status in ("success", "partial"):
        src.consecutive_failures = 0
        src.last_success_at = now_utc
        src.last_error = None
        src.total_records_collected = (src.total_records_collected or 0) + saved

    db.add(ScraperLog(
        source_id=src.id if src else None,
        job_name=res.source_slug,
        status=res.status,
        records_fetched=len(res.rates),
        records_saved=saved,
        records_updated=updated,
        records_skipped_dup=skipped_dup,
        records_flagged=flagged,
        error_message=res.error_message,
        duration_ms=res.duration_ms,
        started_at=now_utc,
        finished_at=datetime.utcnow(),
    ))
    db.commit()

    # Evaluate target price alerts after fresh ingestion
    triggered = evaluate_price_alerts(db)
    return {
        "source": res.source_slug,
        "status": res.status,
        "fetched": len(res.rates),
        "saved": saved,
        "updated": updated,
        "skipped_dup": skipped_dup,
        "flagged": flagged,
        "alerts_triggered": len(triggered) + new_rate_notifs,
    }
