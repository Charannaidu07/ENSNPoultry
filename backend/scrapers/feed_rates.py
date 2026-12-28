"""Feed and raw material (maize, soya DOC, rice bran) rate collector."""
from typing import List
from scrapers.base_scraper import BaseScraper, ScrapedRate


class FeedRateScraper(BaseScraper):
    source_name = "feed_rates"

    def __init__(self, endpoint_url: str = "", enabled: bool = False):
        self.endpoint_url = endpoint_url
        self.enabled = enabled

    def collect(self) -> List[ScrapedRate]:
        if not self.enabled or not self.endpoint_url:
            return []
        return []
