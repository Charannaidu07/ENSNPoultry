"""Day-old chick (DOC) and hatchery-wise rate collector."""
from typing import List
from scrapers.base_scraper import BaseScraper, ScrapedRate


class ChickRateScraper(BaseScraper):
    source_name = "chick_rates"

    def __init__(self, endpoint_url: str = "", enabled: bool = False):
        self.endpoint_url = endpoint_url
        self.enabled = enabled

    def collect(self) -> List[ScrapedRate]:
        if not self.enabled or not self.endpoint_url:
            return []
        return []
