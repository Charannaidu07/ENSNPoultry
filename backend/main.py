from contextlib import asynccontextmanager
import logging
import threading
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database import Base, SessionLocal, engine
import models  # noqa: F401
from routers import farm, rates, reference, system
from scheduler.jobs import run_startup_backfill_if_needed, scheduler, start_scheduler
from services.seed_data import seed_reference_catalog

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_reference_catalog(db)
    finally:
        db.close()

    if settings.RUN_INITIAL_COLLECTION_ON_STARTUP:
        threading.Thread(target=run_startup_backfill_if_needed, daemon=True).start()

    start_scheduler()
    yield
    if scheduler.running:
        scheduler.shutdown(wait=False)


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=f"{settings.TAGLINE} Autonomous real-time Indian poultry market API (zero admin panel, zero sample data).",
    lifespan=lifespan,
)

origins = [o.strip() for o in settings.CORS_ORIGINS.split(",")] if settings.CORS_ORIGINS else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(system.router)
app.include_router(rates.router)
app.include_router(reference.router)
app.include_router(farm.router)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "tagline": settings.TAGLINE,
        "version": settings.APP_VERSION,
        "mode": "autonomous_live_data",
        "health": "/health",
        "status": "/api/status",
        "sources": "/api/sources",
        "docs": "/docs",
    }
