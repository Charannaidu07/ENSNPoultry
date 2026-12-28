"""Data accuracy & verification status engine.

Statuses:
- verified: confirmed by an authorised or reliable source
- reported: received from a registered contributor
- pending: awaiting validation
- outdated: today's price is not available
- conflicting: sources report incompatible prices
- sample: illustrative demonstration data
"""
from datetime import date, datetime, timedelta
from typing import Optional, Tuple

from config import settings


# Reasonable sanity ranges per unit to catch typos / OCR misreads
UNIT_BOUNDS = {
    "INR/kg": (25.0, 900.0),
    "INR/bird": (10.0, 2500.0),
    "INR/egg": (1.5, 100.0),
    "INR/bag": (400.0, 6000.0),
    "INR/quintal": (400.0, 15000.0),
    "INR/tonne": (500.0, 120000.0),
    "INR/unit": (10.0, 50000.0),
}


def validate_rate_candidate(
    rate_value: float,
    unit: str,
    effective_date: date,
    existing_same_day_rate: Optional[float] = None,
    is_authorised_source: bool = False,
    source_channel: str = "app",
) -> Tuple[str, Optional[str]]:
    """Return (verification_status, flag_reason)."""
    low, high = UNIT_BOUNDS.get(unit, (0.01, 1000000.0))
    if rate_value < low or rate_value > high:
        return "pending", f"Rate {rate_value} {unit} outside sanity bounds [{low}, {high}]"

    if effective_date < date.today():
        return "outdated", f"Effective date {effective_date.isoformat()} is older than today"

    if existing_same_day_rate and existing_same_day_rate > 0:
        pct_diff = abs(rate_value - existing_same_day_rate) / existing_same_day_rate * 100.0
        if pct_diff >= settings.CONFLICT_THRESHOLD_PCT:
            return (
                "conflicting",
                f"Differs by {pct_diff:.1f}% from existing rate {existing_same_day_rate} {unit}",
            )

    if is_authorised_source or source_channel == "admin":
        return "verified", None

    if source_channel in ("app", "whatsapp", "email", "trader"):
        return "reported", None

    return "pending", "Awaiting admin validation"


def compute_effective_status(stored_status: str, effective_date: date, updated_at: datetime) -> str:
    """Never label yesterday's rate as today's verified rate."""
    if stored_status == "sample":
        return "sample"
    if effective_date < date.today():
        return "outdated"
    if datetime.utcnow() - updated_at > timedelta(hours=settings.OUTDATED_HOURS):
        if stored_status in ("verified", "reported"):
            return "outdated"
    return stored_status
