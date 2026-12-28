import os
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "ENSN Poultry Market API"
    APP_VERSION: str = "1.0.0"
    TAGLINE: str = "India's Poultry Market in Your Pocket."
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./ensn_poultry.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "dev-only-secret-change-in-production")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    CORS_ORIGINS: str = "*"

    ENABLE_SCHEDULER: bool = True
    DAILY_SYNC_HOUR: int = 6
    DAILY_SYNC_MINUTE: int = 30

    WHATSAPP_VERIFY_TOKEN: str = "ensn-verify-token"
    WHATSAPP_ACCESS_TOKEN: str = ""
    WHATSAPP_PHONE_NUMBER_ID: str = ""

    IMAP_HOST: str = ""
    IMAP_USER: str = ""
    IMAP_PASSWORD: str = ""
    IMAP_FOLDER: str = "INBOX"

    CONFLICT_THRESHOLD_PCT: float = 8.0
    OUTDATED_HOURS: int = 24


settings = Settings()
