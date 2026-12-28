from datetime import date, timedelta
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from scrapers.whatsapp_parser import parse_whatsapp_rate_message
from services.analytics import (
    calculate_fcr_and_mortality,
    calculate_selling_net_return,
    compute_price_analytics,
)
from validation.rate_validator import compute_effective_status, validate_rate_candidate
from ai.predict import forecast_series


def test_whatsapp_parser_extracts_spec_example():
    msg = """AP & TN BROILER RATES

Date: 25-12-2026

Chittoor Paper: 118

Chittoor Billing: 112

Vellore Paper: 120

Vellore Billing: 115

DOC: 35"""
    result = parse_whatsapp_rate_message(msg)
    assert result["effective_date"] == "2026-12-25"
    assert result["count"] == 5
    by_key = {(r["market_slug"], r["product_slug"]): r["rate_value"] for r in result["records"]}
    assert by_key[("chittoor", "broiler-paper")] == 118.0
    assert by_key[("chittoor", "broiler-billing")] == 112.0
    assert by_key[("vellore", "broiler-paper")] == 120.0
    assert by_key[("vellore", "broiler-billing")] == 115.0
    assert by_key[("vellore", "doc-broiler")] == 35.0


def test_validation_detects_conflict_and_outdated():
    status, reason = validate_rate_candidate(
        rate_value=140.0,
        unit="INR/kg",
        effective_date=date.today(),
        existing_same_day_rate=112.0,
    )
    assert status == "conflicting"
    assert "Differs by" in reason

    old_status = compute_effective_status("verified", date.today() - timedelta(days=1), date_to_dt := __import__("datetime").datetime.utcnow())
    assert old_status == "outdated"


def test_analytics_and_calculators():
    series = [{"date": f"2026-12-{i:02d}", "value": 100 + i} for i in range(1, 11)]
    stats = compute_price_analytics(series)
    assert stats["highest"] == 110.0
    assert stats["lowest"] == 101.0
    assert stats["count"] == 10

    sell = calculate_selling_net_return(
        total_weight_kg=1000,
        rate_per_kg=112,
        transport_cost=2000,
        commission_pct=1.0,
        shrinkage_pct=1.5,
        loading_cost=500,
    )
    assert sell["effective_weight_kg"] == 985.0
    assert sell["net_amount"] < sell["gross_amount"]

    fcr = calculate_fcr_and_mortality(
        feed_consumed_kg=3400,
        total_weight_gain_kg=2000,
        chicks_placed=1000,
        total_mortality=40,
        age_days=38,
    )
    assert fcr["fcr"] == 1.7
    assert fcr["mortality_rate_pct"] == 4.0
    assert fcr["surviving_birds"] == 960
    assert fcr["livability_pct"] == 96.0


def test_forecast_series_returns_uncertainty_ranges():
    start = date.today() - timedelta(days=39)
    dates = [start + timedelta(days=i) for i in range(40)]
    values = [105 + (i % 7) * 1.5 for i in range(40)]
    res = forecast_series(dates, values, horizons=[1, 3, 7])
    assert len(res["forecasts"]) == 3
    for f in res["forecasts"]:
        assert f["lower_bound"] <= f["predicted_rate"] <= f["upper_bound"]
    assert "estimates" in res["disclaimer"].lower()
