"""Official NECC Egg Rate collector — https://www.e2necc.com/home/eggprice

Verified live against actual HTML tables:
- Parses all ~34 NECC zones (excluding 'Prevailing Prices' section divider).
- Supports monthly historical backfill via POST form (ddlMonth, ddlYear, rblReportType=DailyReport).
- Converts NECC quoted INR per 100 eggs into exact Decimal INR/egg while storing
  the original per-100-egg value in raw_payload and source_record_ref.
- Skips '-' / blank cells strictly (never copies yesterday's rate into today).
"""
from datetime import date, datetime
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import re
from typing import List, Optional, Tuple
from bs4 import BeautifulSoup

from config import IST
from scrapers.base_scraper import BaseScraper, ScrapedRate, ist_today


NECC_ZONE_STATE_MAP = {
    "ahmedabad": ("Ahmedabad", "Gujarat"),
    "ajmer": ("Ajmer", "Rajasthan"),
    "allahabad": ("Prayagraj", "Uttar Pradesh"),
    "barwala": ("Barwala", "Haryana"),
    "bengaluru": ("Bengaluru", "Karnataka"),
    "bhopal": ("Bhopal", "Madhya Pradesh"),
    "brahmapur": ("Brahmapur", "Odisha"),
    "chennai": ("Chennai", "Tamil Nadu"),
    "chittoor": ("Chittoor", "Andhra Pradesh"),
    "delhi": ("Delhi", "Delhi"),
    "e.godavari": ("East Godavari", "Andhra Pradesh"),
    "hospet": ("Hospet", "Karnataka"),
    "hyderabad": ("Hyderabad", "Telangana"),
    "indore": ("Indore", "Madhya Pradesh"),
    "jabalpur": ("Jabalpur", "Madhya Pradesh"),
    "kanpur": ("Kanpur", "Uttar Pradesh"),
    "kolkata": ("Kolkata", "West Bengal"),
    "ludhiana": ("Ludhiana", "Punjab"),
    "luknow": ("Lucknow", "Uttar Pradesh"),
    "lucknow": ("Lucknow", "Uttar Pradesh"),
    "mumbai": ("Mumbai", "Maharashtra"),
    "muzaffurpur": ("Muzaffarpur", "Bihar"),
    "mysuru": ("Mysuru", "Karnataka"),
    "nagpur": ("Nagpur", "Maharashtra"),
    "namakkal": ("Namakkal", "Tamil Nadu"),
    "patna": ("Patna", "Bihar"),
    "pune": ("Pune", "Maharashtra"),
    "raipur": ("Raipur", "Chhattisgarh"),
    "ranchi": ("Ranchi", "Jharkhand"),
    "surat": ("Surat", "Gujarat"),
    "varanasi": ("Varanasi", "Uttar Pradesh"),
    "vijayawada": ("Vijayawada", "Andhra Pradesh"),
    "vizag": ("Visakhapatnam", "Andhra Pradesh"),
    "w.godavari": ("West Godavari", "Andhra Pradesh"),
    "warangal": ("Warangal", "Telangana"),
}


def _normalize_necc_zone(raw_zone: str) -> Optional[Tuple[str, str, bool]]:
    """Return (canonical_name, state_name, is_cc_reference)."""
    low = raw_zone.strip().lower()
    if not low or "prevailing" in low or "suggested" in low or "average" in low:
        return None
    is_cc = "(cc)" in low
    cleaned = re.sub(r"\s*\([^)]*\)", "", low)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if cleaned in NECC_ZONE_STATE_MAP:
        name, state = NECC_ZONE_STATE_MAP[cleaned]
        return name, state, is_cc
    # Keep newly discovered zones transparently
    return cleaned.title(), "India", is_cc


def _parse_month_table(html: str, year: int, month: int, url: str) -> List[ScrapedRate]:
    soup = BeautifulSoup(html, "html.parser")
    target_table = None
    for tbl in soup.find_all("table"):
        txt = tbl.get_text(" ", strip=True)
        if "Name Of Zone" in txt and "NECC" in txt:
            target_table = tbl
            break
    if target_table is None:
        tables = soup.find_all("table")
        if len(tables) >= 3:
            target_table = tables[2]
    if target_table is None:
        raise ValueError("Could not locate NECC egg price table in HTML response")

    rows = target_table.find_all("tr")
    if len(rows) < 4:
        raise ValueError(f"NECC table unexpectedly short ({len(rows)} rows)")

    header_cols = [c.get_text(" ", strip=True) for c in rows[0].find_all(["th", "td"])]
    day_indices: List[Tuple[int, int]] = []
    for idx, col in enumerate(header_cols[1:], start=1):
        if col.isdigit():
            dnum = int(col)
            if 1 <= dnum <= 31:
                day_indices.append((idx, dnum))

    today_ist = ist_today()
    rates: List[ScrapedRate] = []

    for tr in rows[1:]:
        cols = [c.get_text(" ", strip=True) for c in tr.find_all(["th", "td"])]
        if len(cols) < 2:
            continue
        norm = _normalize_necc_zone(cols[0])
        if norm is None:
            continue
        market_name, state_name, is_cc = norm

        for col_idx, day_num in day_indices:
            if col_idx >= len(cols):
                continue
            cell = cols[col_idx].strip().replace(",", "")
            if not cell or cell in ("-", "—", "NA", "N/A"):
                continue
            try:
                per_100 = Decimal(cell)
            except InvalidOperation:
                continue
            if per_100 <= 0 or per_100 > 3000:
                continue

            try:
                eff_date = date(year, month, day_num)
            except ValueError:
                continue
            if eff_date > today_ist:
                continue

            per_egg = (per_100 / Decimal("100")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
            pub_dt = datetime(year, month, day_num, 6, 30, tzinfo=IST).replace(tzinfo=None)

            rates.append(ScrapedRate(
                market_name=market_name,
                state_name=state_name,
                product_slug="egg-necc",
                rate_value=per_egg,
                unit="INR/egg",
                effective_date=eff_date,
                rate_type="necc",
                source_slug="e2necc",
                source_label="NECC Official (e2necc.com)",
                source_url=url,
                source_record_ref=f"e2necc:{market_name.lower().replace(' ', '-')}:{eff_date.isoformat()}",
                verification_status="verified",
                published_at=pub_dt,
                raw_payload={
                    "raw_zone": cols[0],
                    "price_per_100_eggs": str(per_100),
                    "price_per_tray_30": str((per_100 * Decimal("0.30")).quantize(Decimal("0.01"))),
                    "is_cc_consumption_center": is_cc,
                },
            ))
    return rates


class NECCOfficialScraper(BaseScraper):
    source_slug = "e2necc"
    source_name = "NECC Official Egg Prices"
    URL = "https://www.e2necc.com/home/eggprice"

    def __init__(self, months_back: int = 1, only_recent_days: Optional[int] = None):
        """months_back=1 fetches current month; months_back=3 fetches ~80-90 days of real history."""
        self.months_back = max(1, min(12, months_back))
        self.only_recent_days = only_recent_days

    def collect(self) -> List[ScrapedRate]:
        today = ist_today()
        all_rates: List[ScrapedRate] = []

        # Current month via clean GET
        current_html = self.fetch_html(self.URL)
        all_rates.extend(_parse_month_table(current_html, today.year, today.month, self.URL))

        # Historical months via official POST form
        y, m = today.year, today.month
        for _ in range(self.months_back - 1):
            m -= 1
            if m == 0:
                m = 12
                y -= 1
            form = {
                "ddlMonth": str(m),
                "ddlYear": str(y),
                "rblReportType": "DailyReport",
                "btnReport": "Get Sheet",
            }
            hist_html = self.post_form(self.URL, form)
            all_rates.extend(_parse_month_table(hist_html, y, m, self.URL))

        if self.only_recent_days:
            from datetime import timedelta
            cutoff = today - timedelta(days=self.only_recent_days)
            all_rates = [r for r in all_rates if r.effective_date >= cutoff]

        return all_rates
