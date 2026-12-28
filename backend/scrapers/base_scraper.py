"""Abstract base scraper with strict no-fabrication guardrails."""
from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any, Dict, List, Optional
import time
import httpx


@dataclass
class ScrapedRate:
    market_slug: str
    product_slug: str
    rate_value: float
    unit: str
    effective_date: date
    rate_type: Optional[str] = None
    company_slug: Optional[str] = None
    source_label: str = "scraper"
    raw_payload: Dict[str, Any] = field(default_factory=dict)


@dataclass
class ScrapeResult:
    source_name: str
    status: str  # success, partial, failed, skipped
    rates: List[ScrapedRate] = field(default_factory=list)
    error_message: Optional[str] = None
    duration_ms: int = 0


class BaseScraper(ABC):
    """All collectors must inherit from BaseScraper.

    If a remote site fails or returns unexpected HTML, collectors MUST return
    status='failed' with an empty list — NEVER invent prices or relabel
    yesterday's price as today's price.
    """

    source_name: str = "base"
    timeout_seconds: float = 15.0
    user_agent: str = "ENSN-Poultry-Market/1.0 (+https://github.com/Charannaidu07/ENSNPoultry)"

    def fetch_html(self, url: str) -> str:
        with httpx.Client(timeout=self.timeout_seconds, headers={"User-Agent": self.user_agent}) as client:
            resp = client.get(url, follow_redirects=True)
            resp.raise_for_status()
            return resp.text

    @abstractmethod
    def collect(self) -> List[ScrapedRate]:
        raise NotImplementedError

    def run(self) -> ScrapeResult:
        start = time.monotonic()
        try:
            items = self.collect()
            elapsed = int((time.monotonic() - start) * 1000)
            return ScrapeResult(
                source_name=self.source_name,
                status="success" if items else "skipped",
                rates=items,
                duration_ms=elapsed,
            )
        except Exception as exc:
            elapsed = int((time.monotonic() - start) * 1000)
            return ScrapeResult(
                source_name=self.source_name,
                status="failed",
                rates=[],
                error_message=str(exc),
                duration_ms=elapsed,
            )
