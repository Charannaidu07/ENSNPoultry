"""Authorised parser for daily broiler / chick / egg rate messages received
via WhatsApp Business Cloud API webhook, SMS, or trader submissions.
"""
from datetime import date, datetime
import re
from typing import Dict, List, Optional


KNOWN_MARKETS = {
    "chittoor": "chittoor",
    "ctr": "chittoor",
    "palamaner": "palamaner",
    "punganur": "punganur",
    "kuppam": "kuppam",
    "madanapalle": "madanapalle",
    "tirupati": "tirupati",
    "nagari": "nagari",
    "puttur": "puttur",
    "srikalahasti": "srikalahasti",
    "kadapa": "kadapa",
    "nellore": "nellore",
    "anantapur": "anantapur",
    "vellore": "vellore",
    "vlr": "vellore",
    "gudiyatham": "gudiyatham",
    "ambur": "ambur",
    "ranipet": "ranipet",
    "arcot": "arcot",
    "tirupattur": "tirupattur",
    "krishnagiri": "krishnagiri",
    "hosur": "hosur",
    "palladam": "palladam",
    "namakkal": "namakkal",
    "salem": "salem",
    "coimbatore": "coimbatore",
    "hyderabad": "hyderabad",
    "bengaluru": "bengaluru",
    "bangalore": "bengaluru",
    "chennai": "chennai",
}

DATE_PATTERNS = [
    (re.compile(r"date\s*[:\-]\s*(\d{2})[-/](\d{2})[-/](\d{4})", re.IGNORECASE), "dmy"),
    (re.compile(r"date\s*[:\-]\s*(\d{4})[-/](\d{2})[-/](\d{2})", re.IGNORECASE), "ymd"),
]


def _extract_date(text: str) -> date:
    for pattern, fmt in DATE_PATTERNS:
        m = pattern.search(text)
        if m:
            a, b, c = int(m.group(1)), int(m.group(2)), int(m.group(3))
            try:
                return date(c, b, a) if fmt == "dmy" else date(a, b, c)
            except ValueError:
                pass
    return date.today()


def _detect_product(label: str) -> Optional[Dict[str, str]]:
    low = label.lower()
    if "paper" in low:
        return {"product_slug": "broiler-paper", "rate_type": "paper", "unit": "INR/kg"}
    if "billing" in low:
        return {"product_slug": "broiler-billing", "rate_type": "billing", "unit": "INR/kg"}
    if "lifting" in low or "farm" in low:
        return {"product_slug": "broiler-farm-lifting", "rate_type": "farm_lifting", "unit": "INR/kg"}
    if "wholesale" in low and "egg" not in low:
        return {"product_slug": "broiler-wholesale", "rate_type": "wholesale", "unit": "INR/kg"}
    if "retail" in low and "egg" not in low:
        return {"product_slug": "broiler-retail", "rate_type": "retail", "unit": "INR/kg"}
    if "doc" in low or "chick" in low:
        return {"product_slug": "doc-broiler", "rate_type": "doc", "unit": "INR/bird"}
    if "necc" in low or "egg" in low:
        return {"product_slug": "egg-necc", "rate_type": "necc", "unit": "INR/egg"}
    if "parent" in low:
        return {"product_slug": "parent-chicks", "rate_type": "parent", "unit": "INR/bird"}
    if "starter" in low and "pre" not in low:
        return {"product_slug": "feed-starter", "rate_type": "starter", "unit": "INR/bag"}
    if "pre-starter" in low or "pre starter" in low:
        return {"product_slug": "feed-pre-starter", "rate_type": "pre_starter", "unit": "INR/bag"}
    if "finisher" in low:
        return {"product_slug": "feed-finisher", "rate_type": "finisher", "unit": "INR/bag"}
    return None


def parse_whatsapp_rate_message(message: str, default_market: str = "chittoor") -> Dict:
    """Parse structured or semi-structured rate sheets into validated candidate records."""
    effective_date = _extract_date(message)
    parsed: List[Dict] = []
    unparsed: List[str] = []
    current_market = default_market

    line_re = re.compile(r"^\s*([A-Za-z0-9 &\-/()]+?)\s*[:\-=]\s*(?:₹|Rs\.?|INR)?\s*(\d+(?:\.\d{1,2})?)\s*$", re.IGNORECASE)

    for raw_line in message.splitlines():
        line = raw_line.strip()
        if not line or line.lower().startswith("date"):
            continue
        if "broiler rates" in line.lower() or "egg rates" in line.lower():
            continue

        m = line_re.match(line)
        if not m:
            unparsed.append(line)
            continue

        label, num_str = m.group(1).strip(), m.group(2)
        value = float(num_str)
        low_label = label.lower()

        detected_market = None
        for keyword, slug in KNOWN_MARKETS.items():
            if keyword in low_label:
                detected_market = slug
                current_market = slug
                break

        prod_info = _detect_product(label)
        if not prod_info:
            unparsed.append(line)
            continue

        parsed.append({
            "market_slug": detected_market or current_market,
            "product_slug": prod_info["product_slug"],
            "rate_type": prod_info["rate_type"],
            "rate_value": value,
            "unit": prod_info["unit"],
            "effective_date": effective_date.isoformat(),
            "raw_line": line,
        })

    return {
        "effective_date": effective_date.isoformat(),
        "count": len(parsed),
        "records": parsed,
        "unparsed_lines": unparsed,
        "parsed_at": datetime.utcnow().isoformat(),
    }
