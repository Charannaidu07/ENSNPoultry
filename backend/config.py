import os
from zoneinfo import ZoneInfo
from pydantic_settings import BaseSettings, SettingsConfigDict


IST = ZoneInfo("Asia/Kolkata")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "ENSN Poultry Market API"
    APP_VERSION: str = "2.0.0"
    TAGLINE: str = "India's Poultry Market in Your Pocket."
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production")

    # Persistent PostgreSQL in production; SQLite only for local dev/testing
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./ensn_poultry_live.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-only-secret-change-in-production")
    ADMIN_API_KEY: str = os.getenv("ADMIN_API_KEY", "")
    CORS_ORIGINS: str = "*"

    # STRICT PRODUCTION INTEGRITY: NEVER seed fake/sample rates unless explicitly enabled
    ALLOW_SEED_DEMO_DATA: bool = False

    # Scheduler / worker
    ENABLE_SCHEDULER: bool = True
    RUN_INITIAL_COLLECTION_ON_STARTUP: bool = True
    BROILER_EGG_INTERVAL_MINUTES: int = 15
    CHICK_INTERVAL_MINUTES: int = 30
    FEED_INTERVAL_MINUTES: int = 60
    HISTORY_BACKFILL_MONTHS: int = 3  # Current month + 2 previous months (~80-90 days)
    SOURCE_FAILURE_ALERT_THRESHOLD: int = 3

    # HTTP scraper guardrails
    HTTP_TIMEOUT_SECONDS: float = 20.0
    HTTP_MAX_RETRIES: int = 3
    HTTP_BACKOFF_SECONDS: float = 2.0
    SCRAPER_USER_AGENT: str = (
        "ENSN-Poultry-Market/2.0 (+https://github.com/Charannaidu07/ENSNPoultry)"
    )

    # Validation thresholds
    CONFLICT_THRESHOLD_PCT: float = 8.0
    ABNORMAL_CHANGE_PCT: float = 15.0
    OUTDATED_HOURS: int = 24

    # Optional authorised integrations
    WHATSAPP_VERIFY_TOKEN: str = "ensn-verify-token"
    WHATSAPP_ACCESS_TOKEN: str = ""
    WHATSAPP_PHONE_NUMBER_ID: str = ""
    EXPO_PUSH_ACCESS_TOKEN: str = ""


settings = Settings()
