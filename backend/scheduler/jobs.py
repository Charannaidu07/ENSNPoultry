"""APScheduler automated daily collection & alert evaluation jobs."""
from datetime import datetime
import logging
from apscheduler.schedulers.background import BackgroundScheduler

from config import settings
from database import SessionLocal
from models import DataSource, ScraperLog
from notifications.alert_engine import evaluate_price_alerts
from scrapers.egg_rates import EggRateScraper

logger = logging.getLogger("ensn.scheduler")
scheduler = BackgroundScheduler()


def run_daily_sync_job() -> dict:
    db = SessionLocal()
    summary = {"ran_at": datetime.utcnow().isoformat(), "jobs": []}
    try:
        necc_src = db.query(DataSource).filter(DataSource.name.contains("NECC")).first()
        scraper = EggRateScraper(
            url=necc_src.base_url if necc_src else "",
            enabled=bool(necc_src and necc_src.is_active and necc_src.is_authorised),
        )
        res = scraper.run()
        log = ScraperLog(
            source_id=necc_src.id if necc_src else None,
            job_name=res.source_name,
            status=res.status,
            records_fetched=len(res.rates),
            records_saved=0,
            error_message=res.error_message,
            duration_ms=res.duration_ms,
            started_at=datetime.utcnow(),
            finished_at=datetime.utcnow(),
        )
        db.add(log)
        db.commit()
        summary["jobs"].append({
            "source": res.source_name,
            "status": res.status,
            "fetched": len(res.rates),
            "error": res.error_message,
        })

        triggered = evaluate_price_alerts(db)
        summary["alerts_triggered"] = len(triggered)
    except Exception as exc:
        logger.exception("Daily sync failed: %s", exc)
        summary["error"] = str(exc)
    finally:
        db.close()
    return summary


def start_scheduler() -> None:
    if not settings.ENABLE_SCHEDULER or scheduler.running:
        return
    scheduler.add_job(
        run_daily_sync_job,
        "cron",
        hour=settings.DAILY_SYNC_HOUR,
        minute=settings.DAILY_SYNC_MINUTE,
        id="daily_poultry_sync",
        replace_existing=True,
    )
    scheduler.start()
