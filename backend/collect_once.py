"""One-shot autonomous collection + JSON feed export entrypoint.

Used by GitHub Actions scheduled workflow (`collect-rates.yml`) or cron jobs.
Persists directly to DATABASE_URL (PostgreSQL/Supabase or SQLite snapshot) and
optionally writes CDN-ready static JSON feeds when --export-dir is passed.
"""
import argparse
import json
import logging
import os

from config import settings
from database import Base, SessionLocal, engine
import models  # noqa: F401
from scheduler.jobs import run_live_collection_job
from services.feed_exporter import export_live_feed
from services.seed_data import seed_reference_catalog

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("ensn.collect_once")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--months-back", type=int, default=1, help="Months of NECC history to fetch (1=current, 3=~90d)")
    parser.add_argument("--export-dir", type=str, default="", help="Optional directory to export live JSON feed")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_reference_catalog(db)
        from models import DailyRate
        has_history = db.query(DailyRate).count() >= 500
    finally:
        db.close()

    months = args.months_back if has_history else max(args.months_back, settings.HISTORY_BACKFILL_MONTHS)
    logger.info("Running autonomous live collection (months_back=%d)...", months)
    summary = run_live_collection_job(months_back=months, force=True)

    export_dir = args.export_dir or settings.FEED_OUTPUT_DIR
    if export_dir:
        db = SessionLocal()
        try:
            exp = export_live_feed(db, export_dir)
            summary["exported"] = exp
            logger.info("Exported live JSON feed to %s: %s", export_dir, exp)
        finally:
            db.close()

    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
