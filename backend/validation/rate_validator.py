"""Fully automated price validation & confidence scoring (zero manual approval)."""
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
    "INR/tonne": (Decimal("500"), Decimal("150000")),
    "INR/unit": (Decimal("10"), Decimal("50000")),
}


def validate_and_score_rate(
    rate_value: float | Decimal,
    unit: str,
    effective_date: date,
    is_official_source: bool = False,
    other_source_rate: Optional[float | Decimal] = None,
    previous_day_rate: Optional[float | Decimal] = None,
) -> Tuple[str, Decimal, Optional[str], bool]:
    """Return (confidence_status, confidence_score, flag_reason, should_quarantine)."""
    try:
        val = Decimal(str(rate_value))
    except Exception:
        return "quarantined", Decimal("0.00"), f"Malformed price value: {rate_value}", True

    today_ist = datetime.now(IST).date()
    low, high = UNIT_BOUNDS.get(unit, (Decimal("0.01"), Decimal("1000000")))
    if val < low or val > high:
        return "quarantined", Decimal("0.00"), f"Price {val} {unit} outside valid bounds [{low}, {high}]", True
    if effective_date > today_ist:
        return "quarantined", Decimal("0.00"), f"Future effective date {effective_date.isoformat()}", True

    # Cross-source comparison
    if other_source_rate is not None:
        other = Decimal(str(other_source_rate))
        if other > 0:
            diff_pct = abs(val - other) / other * Decimal("100")
            if diff_pct >= Decimal(str(settings.CONFLICT_THRESHOLD_PCT)):
                return (
                    "conflicting",
                    Decimal("0.55"),
                    f"Differs by {diff_pct:.1f}% from another source ({other} {unit})",
                    False,
                )
            if diff_pct <= Decimal("2.0"):
                status = "official" if is_official_source else "corroborated"
                score = Decimal("0.98") if is_official_source else Decimal("0.94")
                return status, score, None, False

    # Abnormal day-over-day jump check
    if previous_day_rate is not None:
        prev = Decimal(str(previous_day_rate))
        if prev > 0:
            move_pct = abs(val - prev) / prev * Decimal("100")
            if move_pct >= Decimal(str(settings.ABNORMAL_CHANGE_PCT)):
                return (
                    "flagged",
                    Decimal("0.60"),
                    f"Unusual {move_pct:.1f}% move vs prior published rate ({prev} {unit})",
                    False,
                )

    if is_official_source:
        return "official", Decimal("0.95"), None, False
    return "reported", Decimal("0.82"), None, False


def compute_effective_status(stored_status: str, effective_date: date, collected_at: Optional[datetime]) -> str:
    if stored_status in ("conflicting", "flagged"):
        return stored_status
    today_ist = datetime.now(IST).date()
    if effective_date < today_ist:
        return "outdated"
    if collected_at and (datetime.utcnow() - collected_at) > timedelta(hours=settings.OUTDATED_HOURS):
        return "outdated"
    return stored_status
