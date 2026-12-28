from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import (
    AuditLog,
    Company,
    DailyRate,
    DataSource,
    Market,
    Product,
    RateHistory,
    RateSubmission,
    ScraperLog,
)
from scheduler.jobs import run_daily_sync_job
from schemas import AdminManualRateRequest, AdminRateVerifyRequest

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.post("/sync")
def trigger_manual_sync():
    return run_daily_sync_job()


@router.get("/logs")
def get_scraper_logs(limit: int = 50, db: Session = Depends(get_db)):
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
    rows = db.query(DataSource).order_by(DataSource.name).all()
    return {
        "count": len(rows),
        "sources": [
            {
                "id": s.id,
                "name": s.name,
                "source_type": s.source_type,
                "base_url": s.base_url,
                "reliability_score": s.reliability_score,
                "is_authorised": s.is_authorised,
                "is_active": s.is_active,
                "last_success_at": s.last_success_at.isoformat() if s.last_success_at else None,
            }
            for s in rows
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
                "rate_value": r.rate_value,
                "unit": r.unit,
                "source_channel": r.source_channel,
                "notes": r.notes,
                "status": r.status,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.post("/submissions/{submission_id}/verify")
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
        m = db.query(Market).filter(Market.slug == sub.market_slug).first()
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
                previous_rate=prev.rate_value if prev else None,
                unit=sub.unit,
                rate_type=sub.rate_type or p.rate_type,
                verification_status="verified",
                source_label=f"{sub.source_channel} (verified)",
                published_at=datetime.utcnow(),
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
        new_value={"status": sub.status, "rate_value": sub.rate_value},
        reason=payload.reason,
    ))
    db.commit()
    return {"id": sub.id, "status": sub.status}


@router.post("/manual-rate")
def emergency_manual_rate(payload: AdminManualRateRequest, db: Session = Depends(get_db)):
    m = db.query(Market).filter(Market.slug == payload.market_slug.lower()).first()
    p = db.query(Product).filter(Product.slug == payload.product_slug.lower()).first()
    if not m or not p:
        raise HTTPException(status_code=400, detail="Invalid market_slug or product_slug")

    eff = payload.effective_date or date.today()
    prev = (
        db.query(DailyRate)
        .filter(DailyRate.market_id == m.id, DailyRate.product_id == p.id)
        .order_by(DailyRate.effective_date.desc())
        .first()
    )
    dr = DailyRate(
        market_id=m.id,
        product_id=p.id,
        effective_date=eff,
        rate_value=payload.rate_value,
        previous_rate=prev.rate_value if prev else None,
        unit=payload.unit or p.unit,
        rate_type=p.rate_type,
        verification_status=payload.verification_status,
        source_label="admin_manual",
        published_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )
    db.add(dr)
    db.flush()
    db.add(RateHistory(
        daily_rate_id=dr.id,
        market_id=m.id,
        product_id=p.id,
        effective_date=eff,
        rate_value=payload.rate_value,
        previous_rate=prev.rate_value if prev else None,
        revision_number=1,
        change_reason=payload.reason,
        source_label="admin_manual",
        verification_status=payload.verification_status,
    ))
    db.add(AuditLog(
        actor_name=payload.actor_name,
        action="emergency_manual_rate",
        entity_type="daily_rate",
        entity_id=dr.id,
        new_value={"market": m.slug, "product": p.slug, "rate": payload.rate_value},
        reason=payload.reason,
    ))
    db.commit()
    return {"id": dr.id, "status": "saved", "verification_status": dr.verification_status}


@router.get("/audit-logs")
def get_audit_logs(limit: int = 50, db: Session = Depends(get_db)):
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
                "reason": a.reason,
                "created_at": a.created_at.isoformat(),
            }
            for a in rows
        ],
    }
