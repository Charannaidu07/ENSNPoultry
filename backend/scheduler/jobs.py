"""Autonomous multi-source collection engine with distributed DB locking."""
from datetime import datetime, timedelta
import logging
import os
import socket
import uuid
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy.orm import Session

from config import IST, settings
from database import SessionLocal
from models import DailyRate, JobLock
from scrapers.eggandchickenrates_scraper import EggAndChickenRatesScraper
from scrapers.growpoultry_scraper import GrowPoultryScraper
from scrapers.necc_scraper import NECCOfficialScraper
from services.feed_exporter import export_live_feed
from services.ingestion import ingest_scrape_result

logger = logging.getLogger("ensn.scheduler")
scheduler = BackgroundScheduler(timezone=IST)
OWNER_ID = f"{socket.gethostname()}-{os.getpid()}-{uuid.uuid4().hex[:6]}"


def _acquire_lock(db: Session, job_name: str, ttl_seconds: int = 300) -> bool:
    now = datetime.utcnow()
    lock = db.query(JobLock).filter(JobLock.job_name == job_name).first()
    if lock:
        if lock.locked_until > now and lock.owner_id != OWNER_ID:
            return False
        lock.owner_id = OWNER_ID
        lock.locked_at = now
        lock.locked_until = now + timedelta(seconds=ttl_seconds)
    else:
        db.add(JobLock(job_name=job_name, owner_id=OWNER_ID, locked_at=now, locked_until=now + timedelta(seconds=ttl_seconds)))
    try:
        db.commit()
        return True
    except Exception:
        db.rollback()
        return False


def _release_lock(db: Session, job_name: str) -> None:
    try:
        lock = db.query(JobLock).filter(JobLock.job_name == job_name, JobLock.owner_id == OWNER_ID).first()
        if lock:
            db.delete(lock)
            db.commit()
    except Exception:
        db.rollback()


def run_live_collection_job(months_back: int = 1, force: bool = False) -> dict:
    db = SessionLocal()
    job_name = "autonomous_collection_core"
    if not force and not _acquire_lock(db, job_name, ttl_seconds=420):
        db.close()
        return {"status": "skipped", "reason": "Another worker holds the lock"}

    summary = {"ran_at_ist": datetime.now(IST).isoformat(), "jobs": []}
    try:
        # 1. Official NECC Egg Prices (e2necc.com)
        summary["jobs"].append(ingest_scrape_result(db, NECCOfficialScraper(months_back=months_back).run()))
        # 2. Live Broilers, Spent Hens / Cull Birds & NECC Cross-Check (eggandchickenrates.in)
        summary["jobs"].append(ingest_scrape_result(db, EggAndChickenRatesScraper(True, True, True).run()))
        # 3. Public delayed Company-wise Chicks & Soya DOC Feed (growpoultry.in)
        summary["jobs"].append(ingest_scrape_result(db, GrowPoultryScraper().run()))

        if settings.FEED_OUTPUT_DIR:
            summary["exported"] = export_live_feed(db, settings.FEED_OUTPUT_DIR)
    except Exception as exc:
        logger.exception("Autonomous collection error: %s", exc)
        summary["error"] = str(exc)
    finally:
        if not force:
            _release_lock(db, job_name)
        db.close()
    return summary


def run_startup_backfill_if_needed() -> None:
    db = SessionLocal()
    try:
        existing_necc = db.query(DailyRate).filter(DailyRate.source_label.ilike("%NECC%")).count()
    finally:
        db.close()
    if existing_necc < 500:
        logger.info("Initial %d-month real NECC backfill starting...", settings.HISTORY_BACKFILL_MONTHS)
        run_live_collection_job(months_back=settings.HISTORY_BACKFILL_MONTHS, force=True)
    else:
        run_live_collection_job(months_back=1, force=True)


def start_scheduler() -> None:
    if not settings.ENABLE_SCHEDULER or scheduler.running:
        return
    scheduler.add_job(
        run_live_collection_job,
        "interval",
        minutes=settings.BROILER_EGG_INTERVAL_MINUTES,
        kwargs={"months_back": 1, "force": False},
        id="collect_core_15m",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )
    scheduler.add_job(
        run_live_collection_job,
        "cron",
        hour="7,18",
        minute=5,
        kwargs={"months_back": 2, "force": False},
        id="necc_revision_sweep_twice_daily",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )
    scheduler.start()
    logger.info("Autonomous scheduler running in IST (every %d min)", settings.BROILER_EGG_INTERVAL_MINUTES)
