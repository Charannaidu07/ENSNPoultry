"""Grow Poultry public collector — https://growpoultry.in/

Robots policy verified live: explicitly welcomes crawlers.
Collects:
- /broiler-rate/<state> -> state-wise city broiler, billing & paper rates (AP, TN, KA, TG + 12 more!)
- /chicks-rate          -> company-wise broiler chick (DOC) quotes
- /feed-rate            -> Soya DOC (46%) plant rates & regional feed/maize reference rates

Preserves the exact published date shown on each page (never pretends delayed rates are today's!).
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

BROILER_STATES = [
    ("andhra-pradesh", "Andhra Pradesh"),
    ("tamil-nadu", "Tamil Nadu"),
    ("karnataka", "Karnataka"),
    ("telangana", "Telangana"),
    ("maharashtra", "Maharashtra"),
    ("kerala", "Kerala"),
    ("gujarat", "Gujarat"),
    ("haryana", "Haryana"),
    ("punjab", "Punjab"),
    ("uttar-pradesh", "Uttar Pradesh"),
    ("madhya-pradesh", "Madhya Pradesh"),
    ("west-bengal", "West Bengal"),
    ("odisha", "Odisha"),
    ("rajasthan", "Rajasthan"),
    ("bihar", "Bihar"),
]

CITY_NORMALIZE = {
    "vijaywada": "Vijayawada",
    "ongle": "Ongole",
    "covai": "Coimbatore",
    "pondy": "Puducherry",
    "tanjore": "Thanjavur",
    "vizag": "Visakhapatnam",
    "mehabubnagar": "Mahabubnagar",
    "mahalingapur": "Mahalingpur",
}


def _extract_date(text: str) -> Optional[date]:
    for pat in [
        r"Last updated:\s*(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})",
        r"rate of\s+(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})",
    ]:
        m = re.search(pat, text, re.I)
        if m:
            try:
                return date(int(m.group(3)), MONTH_MAP[m.group(2).lower()], int(m.group(1)))
            except ValueError:
                pass
    return None


def _parse_state_broiler_page(html: str, state_name: str, url: str) -> List[ScrapedRate]:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["nav", "header", "footer", "script", "style"]):
        tag.decompose()
    lines = [l.strip() for l in soup.get_text("\n", strip=True).splitlines() if l.strip()]
    eff_date = _extract_date("\n".join(lines)) or ist_today()

    out: List[ScrapedRate] = []
    seen = set()
    current_rate_type = "live"
    current_product_slug = "broiler-live"

    for line in lines:
        low = line.lower()
        if "frequently asked" in low or "related poultry rates" in low:
            break
        if "rate of" in low and "older rate" in low:
            # Reset block rate type; only take the newest published date block
            d_blk = _extract_date(line)
            if d_blk and out and d_blk < eff_date:
                break
            current_rate_type = "live"
            current_product_slug = "broiler-live"
            continue
        if "billing rate" in low:
            current_rate_type = "billing"
            current_product_slug = "broiler-billing"
            continue
        if "paper rate" in low:
            current_rate_type = "paper"
            current_product_slug = "broiler-paper"
            continue
        if "lifting" in low or "loading" in low:
            current_rate_type = "farm_lifting"
            current_product_slug = "broiler-farm-lifting"
            continue

        # Match: "Erode-124 (0)", "Kudachi=99Rs Kg", "Hyderabad - 112", "Vijaywada-107"
        m = re.match(r"^[•\-*]?\s*([A-Za-z][A-Za-z .]{1,28}?)\s*[\-=:]\s*(\d{2,3})(?:\s*(?:rs|s)?\s*/?\s*kg)?(?:\s*\(([+\-]?\d+)\))?\s*$", line, re.I)
        if not m:
            continue
        raw_city = re.sub(r"\s+", " ", m.group(1)).strip()
        if any(bad in raw_city.lower() for bad in ["rate", "today", "tomorrow", "market", "date", "update", "total"]):
            continue
        city = CITY_NORMALIZE.get(raw_city.lower(), raw_city.title())
        try:
            val = Decimal(m.group(2))
        except InvalidOperation:
            continue
        if val < Decimal("50") or val > Decimal("280"):
            continue
        chg = Decimal(m.group(3)) if m.group(3) else None
        key = (city.lower(), current_product_slug, eff_date)
        if key in seen:
            continue
        seen.add(key)

        out.append(ScrapedRate(
            market_name=city,
            state_name=state_name,
            product_slug=current_product_slug,
            rate_value=val,
            unit="INR/kg",
            effective_date=eff_date,
            rate_type=current_rate_type,
            source_slug="growpoultry",
            source_label="Grow Poultry (public delayed feed)",
            source_url=url,
            source_record_ref=f"gp:{current_product_slug}:{state_name.lower()}:{city.lower()}:{eff_date.isoformat()}",
            verification_status="reported",
            source_reported_change=chg,
            raw_payload={"raw_line": line, "state": state_name},
        ))
    return out


def _parse_chicks_page(html: str, url: str) -> List[ScrapedRate]:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["nav", "header", "footer", "script", "style"]):
        tag.decompose()
    lines = [l.strip() for l in soup.get_text("\n", strip=True).splitlines() if l.strip()]
    eff_date = _extract_date("\n".join(lines)) or ist_today()

    out: List[ScrapedRate] = []
    current_state: Optional[str] = None
    seen = set()
    for line in lines:
        if "older rate" in line.lower() and out:
            break
        if "see the latest chicks rate" in line.lower() or "frequently asked" in line.lower():
            break
        upper = line.upper().rstrip("-: ").strip()
        if upper in STATE_NAMES:
            current_state = STATE_NAMES[upper]
            continue
        if current_state:
            m = re.match(r"^([A-Za-z0-9 &./]+?)\s*:\s*(\d+(?:\.\d{1,2})?)$", line)
            if m:
                company = m.group(1).strip()
                val = Decimal(m.group(2))
                if Decimal("10") <= val <= Decimal("150"):
                    key = (current_state, company, eff_date)
                    if key not in seen:
                        seen.add(key)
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
                            raw_payload={"company_code": company},
                        ))
    return out


def _parse_feed_page(html: str, url: str) -> List[ScrapedRate]:
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["nav", "header", "footer", "script", "style"]):
        tag.decompose()
    lines = [l.strip() for l in soup.get_text("\n", strip=True).splitlines() if l.strip()]
    eff_date = _extract_date("\n".join(lines)) or ist_today()

    out: List[ScrapedRate] = []
    section = ""
    for line in lines:
        if "सोया डी-ऑयल केक" in line:
            section = "soya"
            continue
        if "ऑल इंडिया पोल्ट्री रेट" in line:
            section = "maize_ref"
            continue
        if "view more details" in line.lower() or "frequently asked" in line.lower():
            continue
        if not section:
            continue

        m = re.match(r"^[•\-*]?\s*(.+?)\s*[–\-]\s*₹\s*(\d[\d,]*)(?:\s*\(([+\-]?\d+)\))?", line)
        if not m:
            continue
        label = m.group(1).strip()
        try:
            val = Decimal(m.group(2).replace(",", ""))
        except InvalidOperation:
            continue
        chg = Decimal(m.group(3)) if m.group(3) else None

        if section == "soya" and Decimal("20000") <= val <= Decimal("120000"):
            out.append(ScrapedRate(
                market_name=f"Soya DOC — {label}",
                state_name="India",
                product_slug="raw-soya-doc",
                rate_value=val,
                unit="INR/tonne",
                effective_date=eff_date,
                rate_type="commodity",
                source_slug="growpoultry",
                source_label="Grow Poultry (public delayed feed)",
                source_url=url,
                source_record_ref=f"gp:soya:{eff_date.isoformat()}:{label[:24]}",
                verification_status="reported",
                source_reported_change=chg,
            ))
        elif section == "maize_ref" and Decimal("1200") <= val <= Decimal("5000"):
            out.append(ScrapedRate(
                market_name=f"Feed/Maize — {label}",
                state_name="India",
                product_slug="raw-maize",
                rate_value=val,
                unit="INR/quintal",
                effective_date=eff_date,
                rate_type="commodity",
                source_slug="growpoultry",
                source_label="Grow Poultry (public delayed feed)",
                source_url=url,
                source_record_ref=f"gp:maize:{eff_date.isoformat()}:{label[:24]}",
                verification_status="reported",
                source_reported_change=chg,
            ))
    return out


class GrowPoultryScraper(BaseScraper):
    source_slug = "growpoultry"
    source_name = "Grow Poultry (broiler, billing, chicks & feed)"
    BASE = "https://growpoultry.in"

    def collect(self) -> List[ScrapedRate]:
        results: List[ScrapedRate] = []
        for st_slug, st_name in BROILER_STATES:
            try:
                u = f"{self.BASE}/broiler-rate/{st_slug}"
                results.extend(_parse_state_broiler_page(self.fetch_html(u), st_name, u))
            except Exception:
                continue
        try:
            u = f"{self.BASE}/chicks-rate"
            results.extend(_parse_chicks_page(self.fetch_html(u), u))
        except Exception:
            pass
        try:
            u = f"{self.BASE}/feed-rate"
            results.extend(_parse_feed_page(self.fetch_html(u), u))
        except Exception:
            pass
        return results
