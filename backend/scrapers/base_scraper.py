"""Production BaseScraper with retries, exponential backoff, timeouts,
Asia/Kolkata market dates, and strict zero-fabrication guardrails.
"""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal
import logging
import time
from typing import Any, Dict, List, Optional
import httpx

from config import IST, settings

logger = logging.getLogger("ensn.scrapers")


def ist_today() -> date:
    return datetime.now(IST).date()


def ist_now() -> datetime:
    return datetime.now(IST)


@dataclass
class ScrapedRate:
    market_name: str
    state_name: str
    product_slug: str
    rate_value: Decimal
    unit: str
    effective_date: date
    rate_type: str
    source_slug: str
    source_label: str
    source_url: str
    source_record_ref: str
    verification_status: str = "reported"  # reported | verified
    company_slug: Optional[str] = None
    source_reported_change: Optional[Decimal] = None
    published_at: Optional[datetime] = None
    min_rate: Optional[Decimal] = None
    max_rate: Optional[Decimal] = None
    raw_payload: Dict[str, Any] = field(default_factory=dict)


@dataclass
class ScrapeResult:
    source_slug: str
    source_name: str
    status: str  # success, partial, failed, skipped
    rates: List[ScrapedRate] = field(default_factory=list)
    error_message: Optional[str] = None
    duration_ms: int = 0


class BaseScraper(ABC):
    """If a remote source fails, returns unexpected HTML, or requires login,
    collectors MUST return status='failed' or 'skipped' with an empty list.
    NEVER invent prices or relabel yesterday's price as today's price.
    """

    source_slug: str = "base"
    source_name: str = "base"

    def _request(self, method: str, url: str, data: Optional[dict] = None) -> str:
        last_exc: Optional[Exception] = None
        for attempt in range(1, settings.HTTP_MAX_RETRIES + 1):
            try:
                with httpx.Client(
                    timeout=settings.HTTP_TIMEOUT_SECONDS,
                    headers={"User-Agent": settings.SCRAPER_USER_AGENT},
                    follow_redirects=True,
                ) as client:
                    if method.upper() == "POST":
                        resp = client.post(url, data=data)
                    else:
                        resp = client.get(url)
                    resp.raise_for_status()
                    return resp.text
            except Exception as exc:
                last_exc = exc
                if attempt < settings.HTTP_MAX_RETRIES:
                    delay = settings.HTTP_BACKOFF_SECONDS * (2 ** (attempt - 1))
                    logger.warning(
                        "Scraper %s attempt %d/%d failed for %s: %s (retry in %.1fs)",
                        self.source_slug,
                        attempt,
                        settings.HTTP_MAX_RETRIES,
                        url,
                        exc,
                        delay,
                    )
                    time.sleep(delay)
        raise RuntimeError(f"Failed after {settings.HTTP_MAX_RETRIES} retries for {url}: {last_exc}")

    def fetch_html(self, url: str) -> str:
        return self._request("GET", url)

    def post_form(self, url: str, form_data: dict) -> str:
        return self._request("POST", url, data=form_data)

    @abstractmethod
    def collect(self) -> List[ScrapedRate]:
        raise NotImplementedError

    def run(self) -> ScrapeResult:
        start = time.monotonic()
        try:
            items = self.collect()
            elapsed = int((time.monotonic() - start) * 1000)
            return ScrapeResult(
                source_slug=self.source_slug,
                source_name=self.source_name,
                status="success" if items else "skipped",
                rates=items,
                duration_ms=elapsed,
            )
        except Exception as exc:
            elapsed = int((time.monotonic() - start) * 1000)
            logger.exception("Scraper %s failed: %s", self.source_slug, exc)
            return ScrapeResult(
                source_slug=self.source_slug,
                source_name=self.source_name,
                status="failed",
                rates=[],
                error_message=str(exc),
                duration_ms=elapsed,
            )
