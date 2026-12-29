"""Decimal-safe validation & data integrity engine.

Rules:
- Never treat yesterday's rate as today's verified rate.
- Flag abnormal day-over-day jumps (>15%) and cross-source conflicts (>8%).
- Never invent a price when a source fails.
"""
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional, Tuple

from config import IST, settings


UNIT_BOUNDS = {
    "INR/kg": (Decimal("20"), Decimal("900")),
    "INR/bird": (Decimal("10"), Decimal("2500")),
    "INR/egg": (Decimal("1.50"), Decimal("100")),
    "INR/bag": (Decimal("400"), Decimal("6000")),
    "INR/quintal": (Decimal("400"), Decimal("15000")),
    "INR/tonne": (Decimal("500"), Decimal("120000")),
    "INR/unit": (Decimal("10"), Decimal("50000")),
}


def validate_rate_candidate(
    rate_value: float | Decimal,
    unit: str,
    effective_date: date,
    existing_same_day_rate: Optional[float | Decimal] = None,
    previous_day_rate: Optional[float | Decimal] = None,
    is_authorised_source: bool = False,
    source_channel: str = "app",
) -> Tuple[str, Optional[str]]:
    val = Decimal(str(rate_value))
    today_ist = datetime.now(IST).date()

    low, high = UNIT_BOUNDS.get(unit, (Decimal("0.01"), Decimal("1000000")))
    if val < low or val > high:
        return "flagged", f"Rate {val} {unit} outside sanity bounds [{low}, {high}]"

    if effective_date > today_ist:
        return "flagged", f"Effective date {effective_date.isoformat()} is in the future"

    # Cross-source conflict check
    if existing_same_day_rate is not None:
        ex = Decimal(str(existing_same_day_rate))
        if ex > 0:
            pct_diff = abs(val - ex) / ex * Decimal("100")
            if pct_diff >= Decimal(str(settings.CONFLICT_THRESHOLD_PCT)):
                return (
                    "conflicting",
                    f"Differs by {pct_diff:.1f}% from another source rate ({ex} {unit})",
                )

    # Abnormal day-over-day move check
    if previous_day_rate is not None:
        prev = Decimal(str(previous_day_rate))
        if prev > 0:
            move_pct = abs(val - prev) / prev * Decimal("100")
            if move_pct >= Decimal(str(settings.ABNORMAL_CHANGE_PCT)):
                return (
                    "flagged",
                    f"Abnormal move of {move_pct:.1f}% vs previous published rate ({prev} {unit})",
                )

    if effective_date < today_ist:
        # Preserve original verification on historical rows, mark as outdated on live view
        return ("verified" if (is_authorised_source or source_channel == "admin") else "reported"), None

    if source_channel == "admin" or is_authorised_source:
        return "verified", None

    if source_channel in ("app", "whatsapp", "email", "trader", "html_scraper", "official_html"):
        return "reported", None

    return "pending", "Awaiting validation"


def compute_effective_status(stored_status: str, effective_date: date, collected_at: Optional[datetime]) -> str:
    """Never label an older date's rate as today's fresh rate."""
    if stored_status in ("conflicting", "flagged", "pending"):
        return stored_status
    today_ist = datetime.now(IST).date()
    if effective_date < today_ist:
        return "outdated"
    if collected_at and (datetime.utcnow() - collected_at) > timedelta(hours=settings.OUTDATED_HOURS):
        return "outdated"
    return stored_status
