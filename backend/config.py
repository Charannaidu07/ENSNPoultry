import os
from zoneinfo import ZoneInfo
from pydantic_settings import BaseSettings, SettingsConfigDict


IST = ZoneInfo("Asia/Kolkata")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "ENSN Poultry Market API"
    APP_VERSION: str = "3.0.0"
    TAGLINE: str = "India's Poultry Market in Your Pocket."
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production")

    # Persistent PostgreSQL in production; SQLite for local/snapshot persistence
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./ensn_poultry_live.db")
    CORS_ORIGINS: str = "*"

    # Autonomous collection intervals (Asia/Kolkata)
    ENABLE_SCHEDULER: bool = True
    RUN_INITIAL_COLLECTION_ON_STARTUP: bool = True
    BROILER_EGG_INTERVAL_MINUTES: int = 15
    CHICK_LAYER_INTERVAL_MINUTES: int = 30
    PARENT_FEED_INTERVAL_MINUTES: int = 60
    HISTORY_BACKFILL_MONTHS: int = 3
    SOURCE_FAILURE_ALERT_THRESHOLD: int = 3

    # HTTP collector guardrails
    HTTP_TIMEOUT_SECONDS: float = 20.0
    HTTP_MAX_RETRIES: int = 3
    HTTP_BACKOFF_SECONDS: float = 2.0
    SCRAPER_USER_AGENT: str = (
        "ENSN-Poultry-Market/3.0 (+https://github.com/Charannaidu07/ENSNPoultry)"
    )

    # Validation thresholds
    CONFLICT_THRESHOLD_PCT: float = 8.0
    ABNORMAL_CHANGE_PCT: float = 15.0
    OUTDATED_HOURS: int = 24

    # Optional Expo/FCM push credentials (never exposed in APK)
    EXPO_PUSH_ACCESS_TOKEN: str = ""
    FEED_OUTPUT_DIR: str = os.getenv("FEED_OUTPUT_DIR", "")


settings = Settings()
