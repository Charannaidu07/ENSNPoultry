from datetime import datetime
from decimal import Decimal
from typing import Optional
from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from config import IST, settings
from database import get_db
from models import (
    AuditLog,
    Company,
    DailyRate,
    DataSource,
    Market,
    Notification,
    Product,
    RateHistory,
    RateSubmission,
    ScraperLog,
)
from scheduler.jobs import run_live_collection_job
from schemas import AdminManualRateRequest, AdminRateVerifyRequest
from services.market_resolver import make_slug

router = APIRouter(prefix="/api/admin", tags=["Admin"])


def _check_admin_key(x_admin_key: Optional[str] = Header(default=None)):
    """When ADMIN_API_KEY is configured in production, protect mutating admin endpoints."""
    if settings.ADMIN_API_KEY and x_admin_key != settings.ADMIN_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid or missing X-Admin-Key header")


@router.get("/overview")
def get_admin_overview(db: Session = Depends(get_db)):
    today_ist = datetime.now(IST).date()
    sources = db.query(DataSource).all()
    active_sources = [s for s in sources if s.is_active]
    working_sources = [s for s in active_sources if (s.consecutive_failures or 0) == 0 and s.last_success_at is not None]
    failing_sources = [s for s in active_sources if (s.consecutive_failures or 0) > 0]

    total_rates = db.query(func.count(DailyRate.id)).scalar() or 0
    rates_today = db.query(func.count(DailyRate.id)).filter(DailyRate.effective_date == today_ist).scalar() or 0
    markets_covered = db.query(func.count(func.distinct(DailyRate.market_id))).scalar() or 0
    min_date, max_date = db.query(func.min(DailyRate.effective_date), func.max(DailyRate.effective_date)).first()
    distinct_days = db.query(func.count(func.distinct(DailyRate.effective_date))).scalar() or 0
    conflicting = db.query(func.count(DailyRate.id)).filter(DailyRate.verification_status.in_(["conflicting", "flagged"])).scalar() or 0
    outdated = (
        db.query(func.count(DailyRate.id))
        .filter(DailyRate.effective_date < today_ist)
        .scalar()
        or 0
    )
    pending_subs = db.query(func.count(RateSubmission.id)).filter(RateSubmission.status == "pending").scalar() or 0
    health_alerts = (
        db.query(Notification)
        .filter(Notification.category == "source_health")
        .order_by(Notification.created_at.desc())
        .limit(10)
        .all()
    )

    last_success = max((s.last_success_at for s in sources if s.last_success_at), default=None)
    next_run = min((s.next_run_at for s in active_sources if s.next_run_at), default=None)

    return {
        "timezone": "Asia/Kolkata",
        "today_ist": today_ist.isoformat(),
        "total_sources": len(sources),
        "active_sources": len(active_sources),
        "working_sources": len(working_sources),
        "failing_sources": len(failing_sources),
        "total_rates": total_rates,
        "rates_collected_today": rates_today,
        "markets_covered": markets_covered,
        "history_min_date": min_date.isoformat() if min_date else None,
        "history_max_date": max_date.isoformat() if max_date else None,
        "history_distinct_days": distinct_days,
        "conflicting_or_flagged_count": conflicting,
        "historical_rows_older_than_today": outdated,
        "pending_submissions": pending_subs,
        "last_successful_collection": last_success.isoformat() if last_success else None,
        "next_scheduled_collection": next_run.isoformat() if next_run else None,
        "source_alerts": [
            {"title": n.title, "body": n.body, "created_at": n.created_at.isoformat()}
            for n in health_alerts
        ],
    }


@router.post("/sync", dependencies=[Depends(_check_admin_key)])
def trigger_manual_sync(months_back: int = 1):
    return run_live_collection_job(months_back=max(1, min(6, months_back)), force=True)


@router.post("/backfill", dependencies=[Depends(_check_admin_key)])
def trigger_history_backfill(months: int = 3):
    return run_live_collection_job(months_back=max(1, min(12, months)), force=True)


@router.get("/logs")
def get_scraper_logs(limit: int = 60, db: Session = Depends(get_db)):
    rows = db.query(ScraperLog).order_by(ScraperLog.started_at.desc()).limit(limit).all()
    return {
        "count": len(rows),
        "logs": [
            {
                "id": l.id,
                "job_name": l.job_name,
                "status": l.status,
                "records_fetched": l.records_fetched,
                "records_saved": l.records_saved,
                "records_updated": l.records_updated,
                "records_skipped_dup": l.records_skipped_dup,
                "records_flagged": l.records_flagged,
                "error_message": l.error_message,
                "duration_ms": l.duration_ms,
                "started_at": l.started_at.isoformat(),
            }
            for l in rows
        ],
    }


@router.get("/sources")
def list_sources(db: Session = Depends(get_db)):
    rows = db.query(DataSource).order_by(DataSource.is_active.desc(), DataSource.name).all()
    return {
        "count": len(rows),
        "sources": [
            {
                "id": s.id,
                "slug": s.slug,
                "name": s.name,
                "source_type": s.source_type,
                "base_url": s.base_url,
                "access_method": s.access_method,
                "collection_interval_minutes": s.collection_interval_minutes,
                "reliability_score": float(s.reliability_score) if s.reliability_score is not None else 0.0,
                "is_authorised": s.is_authorised,
                "is_active": s.is_active,
                "consecutive_failures": s.consecutive_failures,
                "total_records_collected": s.total_records_collected,
                "last_attempt_at": s.last_attempt_at.isoformat() if s.last_attempt_at else None,
                "last_success_at": s.last_success_at.isoformat() if s.last_success_at else None,
                "next_run_at": s.next_run_at.isoformat() if s.next_run_at else None,
                "last_error": s.last_error,
                "limitations": s.limitations,
            }
            for s in rows
        ],
    }


@router.get("/issues")
def list_rate_issues(limit: int = 50, db: Session = Depends(get_db)):
    rows = (
        db.query(DailyRate)
        .filter(DailyRate.verification_status.in_(["conflicting", "flagged"]))
        .order_by(DailyRate.updated_at.desc())
        .limit(limit)
        .all()
    )
    return {
        "count": len(rows),
        "issues": [
            {
                "id": r.id,
                "market": r.market.name,
                "product": r.product.name,
                "rate_value": float(r.rate_value),
                "unit": r.unit,
                "effective_date": r.effective_date.isoformat(),
                "status": r.verification_status,
                "reason": r.flag_reason,
                "source": r.source_label,
                "source_url": r.source_url,
            }
            for r in rows
        ],
    }


@router.get("/submissions")
def list_submissions(status: str = "", db: Session = Depends(get_db)):
    q = db.query(RateSubmission)
    if status:
        q = q.filter(RateSubmission.status == status)
    rows = q.order_by(RateSubmission.created_at.desc()).limit(100).all()
    return {
        "count": len(rows),
        "submissions": [
            {
                "id": r.id,
                "market_slug": r.market_slug,
                "product_slug": r.product_slug,
                "effective_date": r.effective_date.isoformat(),
                "rate_value": float(r.rate_value),
                "unit": r.unit,
                "source_channel": r.source_channel,
                "notes": r.notes,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.post("/submissions/{submission_id}/verify", dependencies=[Depends(_check_admin_key)])
def verify_submission(
    submission_id: int,
    payload: AdminRateVerifyRequest,
    db: Session = Depends(get_db),
):
    sub = db.query(RateSubmission).filter(RateSubmission.id == submission_id).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Submission not found")

    old_status = sub.status
    sub.status = "approved" if payload.status == "verified" else payload.status
    sub.reviewed_at = datetime.utcnow()

    if payload.status == "verified":
        m = db.query(Market).filter(Market.slug == make_slug(sub.market_slug)).first()
        p = db.query(Product).filter(Product.slug == sub.product_slug).first()
        c = db.query(Company).filter(Company.slug == sub.company_slug).first() if sub.company_slug else None
        if m and p:
            prev = (
                db.query(DailyRate)
                .filter(DailyRate.market_id == m.id, DailyRate.product_id == p.id)
                .order_by(DailyRate.effective_date.desc())
                .first()
            )
            dr = DailyRate(
                market_id=m.id,
                product_id=p.id,
                company_id=c.id if c else None,
                effective_date=sub.effective_date,
                rate_value=sub.rate_value,
                opening_rate=sub.rate_value,
                previous_rate=prev.rate_value if prev else None,
                unit=sub.unit,
                rate_type=sub.rate_type or p.rate_type,
                verification_status="verified",
                source_label=f"{sub.source_channel} (verified)",
                published_at=datetime.utcnow(),
                collected_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(dr)
            db.flush()
            db.add(RateHistory(
                daily_rate_id=dr.id,
                market_id=m.id,
                product_id=p.id,
                effective_date=sub.effective_date,
                rate_value=sub.rate_value,
                previous_rate=prev.rate_value if prev else None,
                unit=sub.unit,
                revision_number=1,
                change_reason=payload.reason or "Admin verified submission",
                source_label=dr.source_label,
                verification_status="verified",
            ))

    db.add(AuditLog(
        actor_name=payload.actor_name,
        action="verify_submission",
        entity_type="rate_submission",
        entity_id=sub.id,
        old_value={"status": old_status},
        new_value={"status": sub.status, "rate_value": str(sub.rate_value)},
        reason=payload.reason,
    ))
    db.commit()
    return {"id": sub.id, "status": sub.status}


@router.post("/manual-rate", dependencies=[Depends(_check_admin_key)])
def emergency_manual_rate(payload: AdminManualRateRequest, db: Session = Depends(get_db)):
    m = db.query(Market).filter(Market.slug == make_slug(payload.market_slug)).first()
    p = db.query(Product).filter(Product.slug == payload.product_slug.lower()).first()
    if not m or not p:
        raise HTTPException(status_code=400, detail="Invalid market_slug or product_slug")

    eff = payload.effective_date or datetime.now(IST).date()
    prev = (
        db.query(DailyRate)
        .filter(DailyRate.market_id == m.id, DailyRate.product_id == p.id)
        .order_by(DailyRate.effective_date.desc())
        .first()
    )
    src = db.query(DataSource).filter(DataSource.slug == "admin_manual").first()
    val = Decimal(str(payload.rate_value))
    dr = DailyRate(
        market_id=m.id,
        product_id=p.id,
        source_id=src.id if src else None,
        effective_date=eff,
        rate_value=val,
        opening_rate=val,
        previous_rate=prev.rate_value if prev else None,
        unit=payload.unit or p.unit,
        rate_type=p.rate_type,
        verification_status=payload.verification_status,
        source_label="Admin Manual Correction",
        published_at=datetime.utcnow(),
        collected_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(dr)
    db.flush()
    db.add(RateHistory(
        daily_rate_id=dr.id,
        market_id=m.id,
        product_id=p.id,
        source_id=src.id if src else None,
        effective_date=eff,
        rate_value=val,
        previous_rate=prev.rate_value if prev else None,
        unit=dr.unit,
        revision_number=1,
        change_reason=payload.reason,
        source_label="Admin Manual Correction",
        verification_status=payload.verification_status,
    ))
    db.add(AuditLog(
        actor_name=payload.actor_name,
        action="emergency_manual_rate",
        entity_type="daily_rate",
        entity_id=dr.id,
        new_value={"market": m.slug, "product": p.slug, "rate": str(val)},
        reason=payload.reason,
    ))
    db.commit()
    return {"id": dr.id, "status": "saved", "verification_status": dr.verification_status}


@router.get("/audit-logs")
def get_audit_logs(limit: int = 60, db: Session = Depends(get_db)):
    rows = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return {
        "count": len(rows),
        "logs": [
            {
                "id": a.id,
                "actor_name": a.actor_name,
                "action": a.action,
                "entity_type": a.entity_type,
                "entity_id": a.entity_id,
                "old_value": a.old_value,
                "new_value": a.new_value,
                "reason": a.reason,
                "created_at": a.created_at.isoformat(),
            }
            for a in rows
        ],
    }
