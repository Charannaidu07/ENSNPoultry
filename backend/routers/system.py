"""Read-only automated system health & source transparency endpoints.

NO admin panel, NO manual triggers, NO mutating endpoints.
"""
from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from config import IST, settings
from database import get_db
from models import DailyRate, DataSource, QuarantinedRecord, ScraperLog

router = APIRouter(tags=["System Health"])


@router.get("/health")
@router.get("/api/health")
def health(db: Session = Depends(get_db)):
    total_rates = db.query(func.count(DailyRate.id)).scalar() or 0
    return {
        "status": "ok",
        "version": settings.APP_VERSION,
        "timezone": "Asia/Kolkata",
        "total_real_observations": total_rates,
    }


@router.get("/api/sources")
def list_sources(db: Session = Depends(get_db)):
    rows = db.query(DataSource).order_by(DataSource.is_active.desc(), DataSource.name).all()
    return {
        "count": len(rows),
        "sources": [
            {
                "slug": s.slug,
                "name": s.name,
                "source_type": s.source_type,
                "base_url": s.base_url,
                "access_method": s.access_method,
                "collection_interval_minutes": s.collection_interval_minutes,
                "is_active": s.is_active,
                "consecutive_failures": s.consecutive_failures,
                "total_records_collected": s.total_records_collected,
                "last_success_at": s.last_success_at.isoformat() if s.last_success_at else None,
                "next_run_at": s.next_run_at.isoformat() if s.next_run_at else None,
                "limitations": s.limitations,
            }
            for s in rows
        ],
    }


@router.get("/api/status")
def system_status(db: Session = Depends(get_db)):
    today_ist = datetime.now(IST).date()
    total_rates = db.query(func.count(DailyRate.id)).scalar() or 0
    rates_today = db.query(func.count(DailyRate.id)).filter(DailyRate.effective_date == today_ist).scalar() or 0
    markets_covered = db.query(func.count(func.distinct(DailyRate.market_id))).scalar() or 0
    min_d, max_d = db.query(func.min(DailyRate.effective_date), func.max(DailyRate.effective_date)).first()
    distinct_days = db.query(func.count(func.distinct(DailyRate.effective_date))).scalar() or 0
    quarantined = db.query(func.count(QuarantinedRecord.id)).scalar() or 0
    conflicting = db.query(func.count(DailyRate.id)).filter(DailyRate.confidence_status.in_(["conflicting", "flagged"])).scalar() or 0
    last_log = db.query(ScraperLog).order_by(ScraperLog.started_at.desc()).first()
    return {
        "timezone": "Asia/Kolkata",
        "today_ist": today_ist.isoformat(),
        "total_real_observations": total_rates,
        "rates_collected_today": rates_today,
        "markets_covered": markets_covered,
        "history_min_date": min_d.isoformat() if min_d else None,
        "history_max_date": max_d.isoformat() if max_d else None,
        "history_distinct_days": distinct_days,
        "quarantined_records": quarantined,
        "conflicting_or_flagged": conflicting,
        "last_collection_status": last_log.status if last_log else None,
        "last_collection_at": last_log.started_at.isoformat() if last_log else None,
    }
