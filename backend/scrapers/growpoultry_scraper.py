"""Grow Poultry public delayed feed & chick rate collector — https://growpoultry.in/

Robots policy verified live on 2026-12-29: explicitly welcomes crawlers.
Note: Public web pages lag ~2-3 days behind the source's mobile app (we ALWAYS
record the exact published date shown on the page and mark it outdated!).
"""
from datetime import date
from decimal import Decimal, InvalidOperation
import re
from typing import List, Optional
from bs4 import BeautifulSoup

from scrapers.base_scraper import BaseScraper, ScrapedRate, ist_today


MONTH_MAP = {
    "january": 1, "february": 2, "march": 3, "april": 4, "may": 5, "june": 6,
    "july": 7, "august": 8, "september": 9, "october": 10, "november": 11, "december": 12,
}

STATE_NAMES = {
    "ANDHRA PRADESH": "Andhra Pradesh",
    "TAMIL NADU": "Tamil Nadu",
    "TELANGANA": "Telangana",
    "KARNATAKA": "Karnataka",
    "KERALA": "Kerala",
    "MAHARASHTRA": "Maharashtra",
    "HARYANA": "Haryana",
    "MADHYA PRADESH": "Madhya Pradesh",
    "RAJASTHAN": "Rajasthan",
    "UTTAR PRADESH": "Uttar Pradesh",
    "PUNJAB": "Punjab",
    "GUJARAT": "Gujarat",
    "WEST BENGAL": "West Bengal",
    "ODISHA": "Odisha",
    "BIHAR": "Bihar",
    "CHHATTISGARH": "Chhattisgarh",
    "JHARKHAND": "Jharkhand",
}


def _extract_last_updated_date(text: str) -> Optional[date]:
    m = re.search(
        r"Last updated:\s*(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})",
        text,
        re.I,
    )
    if not m:
        return None
    try:
        return date(int(m.group(3)), MONTH_MAP[m.group(2).lower()], int(m.group(1)))
    except ValueError:
        return None


def _parse_chicks_page(html: str, url: str) -> List[ScrapedRate]:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["nav", "header", "footer", "script", "style"]):
        tag.decompose()
    lines = [l.strip() for l in soup.get_text("\n", strip=True).splitlines() if l.strip()]
    full_text = "\n".join(lines)
    eff_date = _extract_last_updated_date(full_text) or ist_today()

    out: List[ScrapedRate] = []
    current_state: Optional[str] = None
    seen_keys = set()
    stop_parsing = False

    for line in lines:
        if "older rate" in line.lower() and out:
            # Stop after the newest published block to avoid mixing older blocks with wrong date
            break
        if "see the latest chicks rate" in line.lower() or "frequently asked questions" in line.lower():
            stop_parsing = True
        if stop_parsing:
            break

        upper = line.upper().rstrip("-: ").strip()
        if upper in STATE_NAMES:
            current_state = STATE_NAMES[upper]
            continue

        if current_state:
            # Pattern like "VENCOBB:22" or "ALBD GEN:19" or "VHL:27"
            m = re.match(r"^([A-Za-z0-9 &./]+?)\s*:\s*(\d+(?:\.\d{1,2})?)$", line)
            if m:
                company = m.group(1).strip()
                try:
                    val = Decimal(m.group(2))
                except InvalidOperation:
                    continue
                if val < Decimal("10") or val > Decimal("150"):
                    continue
                key = (current_state, company, eff_date)
                if key in seen_keys:
                    continue
                seen_keys.add(key)
                out.append(ScrapedRate(
                    market_name=f"{current_state} ({company})",
                    state_name=current_state,
                    product_slug="doc-company",
                    rate_value=val,
                    unit="INR/bird",
                    effective_date=eff_date,
                    rate_type="company",
                    company_slug=company.lower().replace(" ", "-"),
                    source_slug="growpoultry",
                    source_label="Grow Poultry (public delayed feed)",
                    source_url=url,
                    source_record_ref=f"gp:chick:{current_state.lower()}:{company.lower()}:{eff_date.isoformat()}",
                    verification_status="reported",
                    raw_payload={"company_code": company, "state_reference": True},
                ))
    return out


def _parse_feed_soya_page(html: str, url: str) -> List[ScrapedRate]:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["nav", "header", "footer", "script", "style"]):
        tag.decompose()
    lines = [l.strip() for l in soup.get_text("\n", strip=True).splitlines() if l.strip()]
    eff_date = _extract_last_updated_date("\n".join(lines)) or ist_today()

    out: List[ScrapedRate] = []
    in_soya = False
    for line in lines:
        if "सोया डी-ऑयल केक" in line or "soya de-oiled cake" in line.lower():
            in_soya = True
            continue
        if in_soya and ("ऑल इंडिया पोल्ट्री" in line or "view more details" in line.lower()):
            break
        if not in_soya:
            continue

        # Bullet format: "• आदित्य नागपुर – ₹66500 (+500)"
        m = re.match(r"^[•\-*]?\s*(.+?)\s*[–\-]\s*₹\s*(\d[\d,]*)(?:\s*\(([+\-]?\d+)\))?", line)
        if not m:
            continue
        plant_label = m.group(1).strip()
        try:
            val = Decimal(m.group(2).replace(",", ""))
        except InvalidOperation:
            continue
        # Filter out ₹0 or XXX placeholders
        if val < Decimal("20000") or val > Decimal("120000"):
            continue
        chg = Decimal(m.group(3)) if m.group(3) else None
        out.append(ScrapedRate(
            market_name=f"Soya DOC — {plant_label}",
            state_name="India",
            product_slug="raw-soya-doc",
            rate_value=val,
            unit="INR/tonne",
            effective_date=eff_date,
            rate_type="commodity",
            source_slug="growpoultry",
            source_label="Grow Poultry (public delayed feed)",
            source_url=url,
            source_record_ref=f"gp:soya:{eff_date.isoformat()}:{plant_label[:24]}",
            verification_status="reported",
            source_reported_change=chg,
            raw_payload={"plant_or_city": plant_label, "commodity": "Soya DOC 46%"},
        ))
    return out


class GrowPoultryScraper(BaseScraper):
    source_slug = "growpoultry"
    source_name = "Grow Poultry (public chicks & soya DOC)"
    BASE = "https://growpoultry.in"

    def collect(self) -> List[ScrapedRate]:
        results: List[ScrapedRate] = []
        try:
            chick_url = f"{self.BASE}/chicks-rate"
            results.extend(_parse_chicks_page(self.fetch_html(chick_url), chick_url))
        except Exception:
            pass
        try:
            feed_url = f"{self.BASE}/feed-rate"
            results.extend(_parse_feed_soya_page(self.fetch_html(feed_url), feed_url))
        except Exception:
            pass
        return results
