"""Parent chicks and breeder stock rate collector."""
from typing import List
from scrapers.base_scraper import BaseScraper, ScrapedRate


class ParentRateScraper(BaseScraper):
    source_name = "parent_rates"

    def __init__(self, endpoint_url: str = "", enabled: bool = False):
        self.endpoint_url = endpoint_url
        self.enabled = enabled

    def collect(self) -> List[ScrapedRate]:
        if not self.enabled or not self.endpoint_url:
            return []
        return []
