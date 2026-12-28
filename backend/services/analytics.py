"""Historical price analytics, moving averages, volatility, and smart selling assistant."""
import math
from typing import Dict, List, Optional


def compute_price_analytics(series: List[Dict]) -> Dict:
    """Given chronologically ordered points [{date, value, ...}], compute stats."""
    if not series:
        return {
            "count": 0,
            "highest": None,
            "lowest": None,
            "average": None,
            "volatility_pct": 0.0,
            "period_change": 0.0,
            "period_change_pct": 0.0,
            "moving_avg_7d": [],
            "moving_avg_15d": [],
        }

    values = [float(p["value"]) for p in series]
    count = len(values)
    highest = max(values)
    lowest = min(values)
    avg = sum(values) / count
    variance = sum((v - avg) ** 2 for v in values) / count if count > 0 else 0.0
    std_dev = math.sqrt(variance)
    volatility_pct = round((std_dev / avg) * 100, 2) if avg else 0.0

    period_change = round(values[-1] - values[0], 2)
    period_change_pct = round((period_change / values[0]) * 100, 2) if values[0] else 0.0

    def moving_avg(window: int) -> List[Optional[float]]:
        out: List[Optional[float]] = []
        for i in range(count):
            start = max(0, i - window + 1)
            chunk = values[start : i + 1]
            out.append(round(sum(chunk) / len(chunk), 2))
        return out

    return {
        "count": count,
        "highest": round(highest, 2),
        "lowest": round(lowest, 2),
        "average": round(avg, 2),
        "std_dev": round(std_dev, 2),
        "volatility_pct": volatility_pct,
        "period_change": period_change,
        "period_change_pct": period_change_pct,
        "moving_avg_7d": moving_avg(7),
        "moving_avg_15d": moving_avg(15),
    }


def calculate_selling_net_return(
    total_weight_kg: float,
    rate_per_kg: float,
    transport_cost: float = 0.0,
    commission_pct: float = 0.0,
    shrinkage_pct: float = 0.0,
    loading_cost: float = 0.0,
    mortality_loss_value: float = 0.0,
) -> Dict:
    """Compare net farmer realization after transport and selling deductions."""
    effective_weight = max(0.0, total_weight_kg * (1.0 - shrinkage_pct / 100.0))
    gross = effective_weight * rate_per_kg
    commission = gross * (commission_pct / 100.0)
    total_deductions = transport_cost + commission + loading_cost + mortality_loss_value
    net_amount = gross - total_deductions
    net_per_kg = net_amount / total_weight_kg if total_weight_kg > 0 else 0.0
    return {
        "effective_weight_kg": round(effective_weight, 2),
        "gross_amount": round(gross, 2),
        "commission_amount": round(commission, 2),
        "total_deductions": round(total_deductions, 2),
        "net_amount": round(net_amount, 2),
        "net_rate_per_kg": round(net_per_kg, 2),
    }


def calculate_fcr_and_mortality(
    feed_consumed_kg: float,
    total_weight_gain_kg: float,
    chicks_placed: int,
    total_mortality: int,
    age_days: int = 38,
) -> Dict:
    fcr = round(feed_consumed_kg / total_weight_gain_kg, 3) if total_weight_gain_kg > 0 else 0.0
    mortality_rate = round((total_mortality / chicks_placed) * 100, 2) if chicks_placed > 0 else 0.0
    surviving = max(0, chicks_placed - total_mortality)
    livability = round((surviving / chicks_placed) * 100, 2) if chicks_placed > 0 else 0.0
    avg_weight = round(total_weight_gain_kg / surviving, 3) if surviving > 0 else 0.0
    epef = round((livability * avg_weight * 100) / (age_days * fcr), 1) if (age_days > 0 and fcr > 0) else 0.0
    return {
        "fcr": fcr,
        "mortality_rate_pct": mortality_rate,
        "surviving_birds": surviving,
        "livability_pct": livability,
        "avg_body_weight_kg": avg_weight,
        "epef": epef,
    }
