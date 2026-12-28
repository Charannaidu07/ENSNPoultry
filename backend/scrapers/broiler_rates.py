"""Broiler paper, billing, farm-lifting scraper connector (HTTPX + BeautifulSoup)."""
from typing import List
from scrapers.base_scraper import BaseScraper, ScrapedRate


class BroilerRateScraper(BaseScraper):
    source_name = "broiler_rates"

    def __init__(self, endpoint_url: str = "", enabled: bool = False):
        self.endpoint_url = endpoint_url
        self.enabled = enabled

    def collect(self) -> List[ScrapedRate]:
        # Hook up authorised partner JSON feed or HTML page here.
        if not self.enabled or not self.endpoint_url:
            return []
        return []
