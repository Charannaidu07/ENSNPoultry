"""Dedicated standalone background worker for persistent live collection.

Run independently of the web API server in Docker Compose or Railway:
    python worker.py
"""
import logging
import signal
import sys
import time

from config import settings
from database import Base, SessionLocal, engine
import models  # noqa: F401
from scheduler.jobs import (
    run_startup_backfill_if_needed,
    scheduler,
    start_scheduler,
)
from services.seed_data import seed_reference_catalog

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("ensn.worker")


def main() -> None:
    logger.info("Starting ENSN Poultry Market Worker v%s (%s)", settings.APP_VERSION, settings.ENVIRONMENT)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_reference_catalog(db)
    finally:
        db.close()

    if settings.RUN_INITIAL_COLLECTION_ON_STARTUP:
        run_startup_backfill_if_needed()

    start_scheduler()

    stop = False

    def _handle_stop(_sig, _frame):
        nonlocal stop
        logger.info("Shutdown signal received; stopping scheduler...")
        stop = True

    signal.signal(signal.SIGINT, _handle_stop)
    signal.signal(signal.SIGTERM, _handle_stop)

    while not stop:
        time.sleep(5)

    if scheduler.running:
        scheduler.shutdown(wait=False)
    logger.info("Worker stopped cleanly.")
    sys.exit(0)


if __name__ == "__main__":
    main()
