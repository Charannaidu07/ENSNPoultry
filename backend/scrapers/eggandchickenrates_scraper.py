"""Egg & Chicken Rates collector — https://eggandchickenrates.in/

Robots policy verified live on 2026-12-29:
    User-agent: *
    Allow: /
    Disallow: /sponsor/

Collects REAL published daily rates from:
- /broiler-rate-today/  -> live broiler reference rates (35+ markets) + cull bird table
- /cull-bird-rate-today/ -> spent hen / cull bird rates (9+ markets)
- /egg-rate-today/       -> NECC egg rates (cross-checks e2necc.com)

Preserves original market date when a row reads "28 Dec rate · today's not out yet".
Never relabels yesterday's rate as today's rate.
Never invents billing rates by subtracting an arbitrary margin.
"""
from datetime import date, datetime
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import re
from typing import List, Optional, Tuple
from bs4 import BeautifulSoup

from scrapers.base_scraper import BaseScraper, ScrapedRate, ist_today


MONTH_MAP = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
}

MARKET_ALIASES = {
    "bengaluru (bangalore)": "Bengaluru",
    "bangalore": "Bengaluru",
    "mysuru (mysore)": "Mysuru",
    "belagavi (belgaum)": "Belagavi",
    "visakhapatnam (vizag)": "Visakhapatnam",
    "vizag": "Visakhapatnam",
    "godavari": "East Godavari",
    "east godavari": "East Godavari",
    "west godavari": "West Godavari",
}

KNOWN_STATES = {
    "andhra pradesh", "tamil nadu", "telangana", "karnataka", "kerala",
    "maharashtra", "gujarat", "madhya pradesh", "uttar pradesh", "west bengal",
    "rajasthan", "punjab", "haryana", "bihar", "odisha", "jharkhand",
    "chhattisgarh", "assam", "delhi", "puducherry", "goa", "other",
}


def _parse_money(text: str) -> Optional[Decimal]:
    m = re.search(r"(\d+(?:,\d+)*(?:\.\d{1,2})?)", text.replace("₹", ""))
    if not m:
        return None
    try:
        return Decimal(m.group(1).replace(",", ""))
    except InvalidOperation:
        return None


def _parse_change(text: str) -> Optional[Decimal]:
    low = text.lower()
    if "no change" in low or text.strip() in ("—", "-", ""):
        return Decimal("0")
    val = _parse_money(text)
    if val is None:
        return None
    if "▼" in text or "down" in low or "-" in text:
        return -val
    return val


def _extract_market_and_date(raw_cell: str, page_default_date: date) -> Tuple[str, date, bool]:
    """Parse 'Belagavi (Belgaum) 28 Dec rate · today's not out yet' -> ('Belagavi', 2026-12-28, True)."""
    is_outdated_note = "not out yet" in raw_cell.lower()
    dm = re.search(r"(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)", raw_cell, re.I)
    eff_date = page_default_date
    if dm:
        day_n = int(dm.group(1))
        mon_n = MONTH_MAP[dm.group(2).lower()]
        yr = page_default_date.year
        # Handle Jan page referencing late Dec
        if mon_n > page_default_date.month + 1:
            yr -= 1
        try:
            eff_date = date(yr, mon_n, day_n)
        except ValueError:
            eff_date = page_default_date

    # Remove date & note suffix
    cleaned = re.split(r"\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b|·", raw_cell, maxsplit=1, flags=re.I)[0]
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    low = cleaned.lower()
    canonical = MARKET_ALIASES.get(low, cleaned)
    return canonical, eff_date, is_outdated_note


def _extract_page_date(soup: BeautifulSoup) -> date:
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    m = re.search(r"(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:\s+(\d{4}))?", title, re.I)
    today = ist_today()
    if m:
        dnum = int(m.group(1))
        mnum = MONTH_MAP[m.group(2).lower()]
        yr = int(m.group(3)) if m.group(3) else today.year
        try:
            return date(yr, mnum, dnum)
        except ValueError:
            return today
    return today


def _parse_market_table(
    table,
    page_date: date,
    product_slug: str,
    rate_type: str,
    unit: str,
    source_url: str,
    divide_by_100: bool = False,
) -> List[ScrapedRate]:
    out: List[ScrapedRate] = []
    current_state = "India"
    for tr in table.find_all("tr"):
        cols = [c.get_text(" ", strip=True) for c in tr.find_all(["th", "td"])]
        if not cols:
            continue
        if len(cols) == 1:
            candidate = cols[0].strip()
            if candidate.lower() in KNOWN_STATES:
                current_state = "India" if candidate.lower() == "other" else candidate
            continue
        if cols[0].lower() == "market":
            continue
        if len(cols) < 2:
            continue

        market_name, eff_date, is_outdated_note = _extract_market_and_date(cols[0], page_date)
        if not market_name:
            continue

        raw_price_text = cols[1].split("₹")[1] if "₹" in cols[1] else cols[1]
        raw_val = _parse_money(raw_price_text)
        if raw_val is None or raw_val <= 0:
            continue

        if divide_by_100:
            val = (raw_val / Decimal("100")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        else:
            val = raw_val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        change_col = cols[-1] if len(cols) >= 3 else ""
        change_val = _parse_change(change_col)
        if divide_by_100 and change_val is not None:
            change_val = (change_val / Decimal("100")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

        # Infer state for known Kpfba Karnataka rows under "Other"
        state_name = current_state
        if state_name == "India" and any(k in market_name.lower() for k in ["kpfba", "davangere", "hubli", "kolar", "mahalingpur", "shimoga", "tumkur"]):
            state_name = "Karnataka"

        out.append(ScrapedRate(
            market_name=market_name,
            state_name=state_name,
            product_slug=product_slug,
            rate_value=val,
            unit=unit,
            effective_date=eff_date,
            rate_type=rate_type,
            source_slug="eggandchickenrates",
            source_label="Egg & Chicken Rates",
            source_url=source_url,
            source_record_ref=f"ecr:{product_slug}:{market_name.lower().replace(' ', '-')}:{eff_date.isoformat()}",
            verification_status="reported",
            source_reported_change=change_val,
            raw_payload={
                "raw_market_cell": cols[0],
                "raw_price_cell": cols[1],
                "raw_change_cell": change_col,
                "outdated_note_from_source": is_outdated_note,
            },
        ))
    return out


class EggAndChickenRatesScraper(BaseScraper):
    source_slug = "eggandchickenrates"
    source_name = "Egg & Chicken Rates (eggandchickenrates.in)"
    BASE = "https://eggandchickenrates.in"

    def __init__(self, include_eggs: bool = True, include_broilers: bool = True, include_cull: bool = True):
        self.include_eggs = include_eggs
        self.include_broilers = include_broilers
        self.include_cull = include_cull

    def collect(self) -> List[ScrapedRate]:
        results: List[ScrapedRate] = []

        if self.include_broilers:
            url = f"{self.BASE}/broiler-rate-today/"
            html = self.fetch_html(url)
            soup = BeautifulSoup(html, "html.parser")
            page_date = _extract_page_date(soup)
            tables = soup.find_all("table")
            if tables:
                results.extend(_parse_market_table(
                    tables[0], page_date, "broiler-live", "live", "INR/kg", url,
                ))
            # Table 2 on /broiler-rate-today/ holds cull bird / spent hen rates
            if len(tables) >= 3 and self.include_cull:
                cull_url = f"{self.BASE}/cull-bird-rate-today/"
                try:
                    c_html = self.fetch_html(cull_url)
                    c_soup = BeautifulSoup(c_html, "html.parser")
                    c_date = _extract_page_date(c_soup)
                    c_tables = c_soup.find_all("table")
                    if c_tables:
                        results.extend(_parse_market_table(
                            c_tables[0], c_date, "spent-hens", "cull", "INR/kg", cull_url,
                        ))
                except Exception:
                    # Fallback to cull table on broiler page with honest date
                    results.extend(_parse_market_table(
                        tables[2], page_date, "spent-hens", "cull", "INR/kg", url,
                    ))

        if self.include_eggs:
            url = f"{self.BASE}/egg-rate-today/"
            html = self.fetch_html(url)
            soup = BeautifulSoup(html, "html.parser")
            page_date = _extract_page_date(soup)
            tables = soup.find_all("table")
            if tables:
                results.extend(_parse_market_table(
                    tables[0], page_date, "egg-necc", "necc", "INR/egg", url, divide_by_100=True,
                ))

        return results
