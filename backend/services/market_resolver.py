"""Canonical market resolution & dynamic auto-discovery from live sources.

NEVER assigns one city's rate to another city. Every distinct market published
by a real data source gets its own Market record.
"""
import hashlib
import re
from typing import Dict
from sqlalchemy.orm import Session

from models import Market, State


SLUG_ALIASES: Dict[str, str] = {
    "bengaluru (bangalore)": "bengaluru",
    "bangalore": "bengaluru",
    "mysuru (mysore)": "mysuru",
    "visakhapatnam (vizag)": "visakhapatnam",
    "vizag": "visakhapatnam",
    "belagavi (belgaum)": "belagavi",
    "east godavari": "east-godavari",
    "west godavari": "west-godavari",
    "e.godavari": "east-godavari",
    "w.godavari": "west-godavari",
}

STATE_CODE_BY_NAME: Dict[str, str] = {
    "andhra pradesh": "AP",
    "tamil nadu": "TN",
    "telangana": "TS",
    "karnataka": "KA",
    "kerala": "KL",
    "puducherry": "PY",
    "maharashtra": "MH",
    "gujarat": "GJ",
    "rajasthan": "RJ",
    "madhya pradesh": "MP",
    "uttar pradesh": "UP",
    "delhi": "DL",
    "punjab": "PB",
    "haryana": "HR",
    "west bengal": "WB",
    "odisha": "OD",
    "bihar": "BR",
    "jharkhand": "JH",
    "chhattisgarh": "CG",
    "assam": "AS",
    "goa": "GA",
}


def make_slug(name: str) -> str:
    low = name.strip().lower()
    if low in SLUG_ALIASES:
        return SLUG_ALIASES[low]
    s = re.sub(r"[^a-z0-9]+", "-", low).strip("-")
    # Preserve distinct non-ASCII market/plant names (e.g., Hindi Soya DOC plants)
    if any(ord(ch) > 127 for ch in low):
        h = hashlib.sha1(low.encode("utf-8")).hexdigest()[:8]
        return f"{s}-{h}" if s else f"mkt-{h}"
    return s or "unknown-market"


def resolve_or_create_market(
    db: Session,
    market_name: str,
    state_name: str,
    discovered_from: str,
) -> Market:
    slug = make_slug(market_name)
    existing = db.query(Market).filter(Market.slug == slug).first()
    if existing:
        return existing

    # Find matching state (or fallback to an 'India' / AP? NO — create/use exact state!)
    st_low = (state_name or "India").strip().lower()
    state = None
    if st_low in STATE_CODE_BY_NAME:
        state = db.query(State).filter(State.code == STATE_CODE_BY_NAME[st_low]).first()
    if not state:
        state = db.query(State).filter(State.name.ilike(state_name)).first()
    if not state:
        state = db.query(State).filter(State.code == "IN").first()
    if not state:
        state = State(name="All India (Unspecified)", code="IN", region_type="state", priority=3)
        db.add(state)
        db.flush()

    prio = 1 if state.code in ("AP", "TN") else (2 if state.code in ("TS", "KA", "KL", "PY") else 3)
    m = Market(
        slug=slug,
        name=market_name.strip(),
        state_id=state.id,
        priority=prio,
        discovered_from=discovered_from,
        is_active=True,
    )
    db.add(m)
    db.flush()
    return m
