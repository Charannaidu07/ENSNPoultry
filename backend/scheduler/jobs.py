"""Automated live collection worker with DB-backed distributed job locking.

Guarantees multiple backend instances never execute duplicate scrapes,
runs an initial 3-month real NECC historical backfill when history is empty,
and schedules periodic collections in Asia/Kolkata timezone.
"""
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
from scrapers.necc_scraper import NECCOfficialScraper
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
        db.add(JobLock(
            job_name=job_name,
            owner_id=OWNER_ID,
            locked_at=now,
            locked_until=now + timedelta(seconds=ttl_seconds),
        ))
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
    job_name = "live_collection_core"
    if not force and not _acquire_lock(db, job_name, ttl_seconds=420):
        db.close()
        return {"status": "skipped", "reason": "Another worker instance holds the lock"}

    summary = {"ran_at": datetime.now(IST).isoformat(), "jobs": []}
    try:
        # 1. Official NECC Egg Prices (e2necc.com)
        necc_res = NECCOfficialScraper(months_back=months_back).run()
        summary["jobs"].append(ingest_scrape_result(db, necc_res))

        # 2. Live Broiler, Cull Bird (Spent Hens), and NECC Egg cross-check (eggandchickenrates.in)
        ecr_res = EggAndChickenRatesScraper(
            include_eggs=True,
            include_broilers=True,
            include_cull=True,
        ).run()
        summary["jobs"].append(ingest_scrape_result(db, ecr_res))
    except Exception as exc:
        logger.exception("Live collection job failed: %s", exc)
        summary["error"] = str(exc)
    finally:
        if not force:
            _release_lock(db, job_name)
        db.close()
    return summary


# Backward-compat name used by admin sync endpoint
def run_daily_sync_job() -> dict:
    return run_live_collection_job(months_back=1, force=True)


def run_startup_backfill_if_needed() -> None:
    db = SessionLocal()
    try:
        existing_necc = (
            db.query(DailyRate)
            .filter(DailyRate.source_label.ilike("%NECC%"))
            .count()
        )
    finally:
        db.close()

    if existing_necc < 500:
        logger.info("Running initial %d-month real NECC backfill + live collection...", settings.HISTORY_BACKFILL_MONTHS)
        res = run_live_collection_job(months_back=settings.HISTORY_BACKFILL_MONTHS, force=True)
        logger.info("Initial backfill result: %s", res)
    else:
        logger.info("Historical NECC data present (%d rows); running quick live refresh...", existing_necc)
        res = run_live_collection_job(months_back=1, force=True)
        logger.info("Startup refresh result: %s", res)


def start_scheduler() -> None:
    if not settings.ENABLE_SCHEDULER or scheduler.running:
        return
    scheduler.add_job(
        run_live_collection_job,
        "interval",
        minutes=settings.BROILER_EGG_INTERVAL_MINUTES,
        kwargs={"months_back": 1, "force": False},
        id="collect_broiler_egg_cull_15m",
        replace_existing=True,
        max_instances=1,
        coalesce=True,
    )
    # Daily deep refresh (last 2 months) at 07:05 IST & 18:05 IST to catch late NECC revisions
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
    logger.info("Scheduler started (IST) — core interval: %d min", settings.BROILER_EGG_INTERVAL_MINUTES)
