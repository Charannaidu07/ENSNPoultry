"""Exports REAL collected database rates to static CDN-ready JSON feeds.

Enables zero-cost, never-sleeping, 24/7 autonomous delivery via GitHub Actions
(`data` branch) alongside FastAPI + PostgreSQL deployment.
ZERO fake or placeholder records are ever emitted.
"""
from datetime import datetime
from decimal import Decimal
import json
import os
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from config import IST
from models import Category, Company, DailyRate, DataSource, Market, Product
from validation.rate_validator import compute_effective_status


def _f(v):
    return float(v) if v is not None else None


def export_live_feed(db: Session, output_dir: str) -> dict:
    os.makedirs(output_dir, exist_ok=True)
    hist_dir = os.path.join(output_dir, "history")
    os.makedirs(hist_dir, exist_ok=True)

    today_ist = datetime.now(IST).date()
    generated_at = datetime.now(IST).isoformat()

    # Latest real observation per (market, product, source, rate_type)
    rows = (
        db.query(DailyRate)
        .join(Market, DailyRate.market_id == Market.id)
        .join(Product, DailyRate.product_id == Product.id)
        .join(Category, Product.category_id == Category.id)
        .options(
            joinedload(DailyRate.market).joinedload(Market.state),
            joinedload(DailyRate.market).joinedload(Market.district),
            joinedload(DailyRate.product).joinedload(Product.category),
            joinedload(DailyRate.company),
        )
        .order_by(DailyRate.effective_date.desc(), DailyRate.updated_at.desc())
        .all()
    )

    seen = set()
    latest_rates = []
    for r in rows:
        key = (r.market_id, r.product_id, r.source_id, r.rate_type)
        if key in seen:
            continue
        seen.add(key)
        cur = Decimal(str(r.rate_value))
        prev = Decimal(str(r.previous_rate)) if r.previous_rate is not None else None
        if r.source_reported_change is not None:
            chg = float(r.source_reported_change)
        elif prev is not None:
            chg = float(cur - prev)
        else:
            chg = None
        chg_pct = round((chg / float(prev)) * 100.0, 2) if (chg is not None and prev and prev > 0) else None
        eff_status = compute_effective_status(r.confidence_status, r.effective_date, r.collected_at)
        latest_rates.append({
            "id": r.id,
            "market": r.market.name,
            "market_slug": r.market.slug,
            "state": r.market.state.name,
            "district": r.market.district.name if r.market.district else None,
            "category": r.product.category.name,
            "category_slug": r.product.category.slug,
            "product": r.product.name,
            "product_slug": r.product.slug,
            "rate_type": r.rate_type,
            "company": r.company.name if r.company else None,
            "effective_date": r.effective_date.isoformat(),
            "is_today": r.effective_date == today_ist,
            "rate_value": float(cur),
            "opening_rate": _f(r.opening_rate),
            "previous_rate": _f(prev),
            "change": round(chg, 2) if chg is not None else None,
            "change_pct": chg_pct,
            "currency": r.currency or "INR",
            "unit": r.unit,
            "confidence_status": eff_status,
            "confidence_score": _f(r.confidence_score),
            "source": r.source_label,
            "source_url": r.source_url,
            "revision_number": r.revision_number,
            "published_at": r.published_at.isoformat() if r.published_at else None,
            "collected_at": r.collected_at.isoformat() if r.collected_at else None,
            "flag_reason": r.flag_reason,
        })

    # Markets with real coverage metrics
    agg = (
        db.query(DailyRate.market_id, func.count(DailyRate.id), func.max(DailyRate.effective_date))
        .group_by(DailyRate.market_id)
        .all()
    )
    agg_map = {mid: (cnt, mx) for mid, cnt, mx in agg}
    markets_out = []
    for m in db.query(Market).options(joinedload(Market.state), joinedload(Market.district)).order_by(Market.priority, Market.name).all():
        cnt, mx = agg_map.get(m.id, (0, None))
        markets_out.append({
            "id": m.id,
            "slug": m.slug,
            "name": m.name,
            "state": m.state.name,
            "state_code": m.state.code,
            "district": m.district.name if m.district else None,
            "priority": m.priority,
            "has_live_rates": cnt > 0,
            "rate_count": cnt,
            "last_rate_date": mx.isoformat() if mx else None,
        })

    sources_out = [
        {
            "slug": s.slug,
            "name": s.name,
            "base_url": s.base_url,
            "access_method": s.access_method,
            "is_active": s.is_active,
            "collection_interval_minutes": s.collection_interval_minutes,
            "total_records_collected": s.total_records_collected,
            "consecutive_failures": s.consecutive_failures,
            "last_success_at": s.last_success_at.isoformat() if s.last_success_at else None,
            "limitations": s.limitations,
        }
        for s in db.query(DataSource).order_by(DataSource.is_active.desc(), DataSource.name).all()
    ]

    companies_out = [
        {
            "slug": c.slug,
            "name": c.name,
            "company_type": c.company_type,
            "covered_categories": c.covered_categories,
            "headquarters": c.headquarters,
            "notes": c.notes,
        }
        for c in db.query(Company).order_by(Company.name).all()
    ]

    min_d, max_d = db.query(func.min(DailyRate.effective_date), func.max(DailyRate.effective_date)).first()
    total_rows = db.query(func.count(DailyRate.id)).scalar() or 0
    distinct_days = db.query(func.count(func.distinct(DailyRate.effective_date))).scalar() or 0

    latest_payload = {
        "schema_version": "3.0",
        "generated_at_ist": generated_at,
        "today_ist": today_ist.isoformat(),
        "total_stored_observations": total_rows,
        "history_min_date": min_d.isoformat() if min_d else None,
        "history_max_date": max_d.isoformat() if max_d else None,
        "history_distinct_days": distinct_days,
        "markets_with_data": sum(1 for m in markets_out if m["has_live_rates"]),
        "rates": latest_rates,
        "markets": markets_out,
        "sources": sources_out,
        "companies": companies_out,
    }

    with open(os.path.join(output_dir, "latest.json"), "w", encoding="utf-8") as f:
        json.dump(latest_payload, f, ensure_ascii=False, separators=(",", ":"))

    # Per-market history files (compact, real observations only)
    by_market_prod: dict = {}
    for r in rows:
        mslug = r.market.slug
        pslug = r.product.slug
        by_market_prod.setdefault(mslug, {}).setdefault(pslug, {})
        dk = r.effective_date.isoformat()
        existing = by_market_prod[mslug][pslug].get(dk)
        # Prefer official e2necc when multiple sources exist for same date
        if existing is None or (r.source_url and "e2necc" in r.source_url):
            by_market_prod[mslug][pslug][dk] = {
                "date": dk,
                "value": float(r.rate_value),
                "unit": r.unit,
                "confidence_status": r.confidence_status,
                "source": r.source_label,
                "source_url": r.source_url,
            }

    for mslug, prod_dict in by_market_prod.items():
        clean = {
            pslug: [dmap[k] for k in sorted(dmap.keys())]
            for pslug, dmap in prod_dict.items()
        }
        with open(os.path.join(hist_dir, f"{mslug}.json"), "w", encoding="utf-8") as f:
            json.dump({"market_slug": mslug, "generated_at_ist": generated_at, "products": clean}, f, ensure_ascii=False, separators=(",", ":"))

    return {
        "latest_rates": len(latest_rates),
        "markets_exported": len(by_market_prod),
        "total_observations": total_rows,
        "distinct_days": distinct_days,
    }
