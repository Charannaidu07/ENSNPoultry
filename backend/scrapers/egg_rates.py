"""NECC & regional egg rate collector.

Disabled by default until authorised API/terms verification is configured.
Never fabricates fallback rates.
"""
from datetime import date
from typing import List
from bs4 import BeautifulSoup

from scrapers.base_scraper import BaseScraper, ScrapedRate


class EggRateScraper(BaseScraper):
    source_name = "necc_egg_rates"

    def __init__(self, url: str = "", enabled: bool = False):
        self.url = url
        self.enabled = enabled

    def collect(self) -> List[ScrapedRate]:
        if not self.enabled or not self.url:
            return []
        html = self.fetch_html(self.url)
        soup = BeautifulSoup(html, "html.parser")
        results: List[ScrapedRate] = []
        today = date.today()
        for row in soup.select("table tr"):
            cols = [c.get_text(strip=True) for c in row.find_all(["td", "th"])]
            if len(cols) >= 2:
                city = cols[0].lower()
                if "chittoor" in city or "namakkal" in city or "hyderabad" in city:
                    try:
                        # Convert per-100-egg quotes if applicable
                        val = float(cols[1].replace(",", ""))
                        unit_val = round(val / 100.0, 2) if val > 25 else round(val, 2)
                        slug = "chittoor" if "chittoor" in city else ("namakkal" if "namakkal" in city else "hyderabad")
                        results.append(ScrapedRate(
                            market_slug=slug,
                            product_slug="egg-necc",
                            rate_value=unit_val,
                            unit="INR/egg",
                            effective_date=today,
                            rate_type="necc",
                            source_label="necc_web",
                        ))
                    except ValueError:
                        continue
        return results
