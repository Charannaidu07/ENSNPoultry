"""Generate tomorrow, 3-day and 7-day estimated price forecasts with uncertainty bands."""
from datetime import date, timedelta
from typing import Dict, List
import numpy as np

from ai.train_model import train_and_evaluate


def forecast_series(
    dates: List[date],
    values: List[float],
    horizons: List[int] = [1, 3, 7],
) -> Dict:
    if not values:
        return {
            "model_name": "No data",
            "baseline_mae": 0.0,
            "model_mae": 0.0,
            "forecasts": [],
            "demand_analysis": "Insufficient historical data for demand analysis.",
            "seasonal_note": "Upload or collect more historical data to unlock seasonal cues.",
            "anomaly_detected": False,
            "anomaly_note": None,
            "disclaimer": "All predictions are statistical estimates with uncertainty ranges, never guaranteed prices.",
        }

    bundle = train_and_evaluate(values, lags=7)
    model = bundle["model"]
    std = bundle["residual_std"]
    last_date = dates[-1]
    current = float(values[-1])

    rolling = list(map(float, values))
    step_preds: Dict[int, float] = {}
    max_h = max(horizons)

    for step in range(1, max_h + 1):
        if model is not None and len(rolling) >= 7:
            window = rolling[-7:]
            feat = np.array([window + [float(np.mean(window[-3:])), float(np.mean(window)), window[-1] - window[0]]])
            raw_pred = float(model.predict(feat)[0])
            # Blend conservatively with recent momentum if baseline beats RF
            if bundle["model_mae"] > bundle["baseline_mae"]:
                pred = round(0.65 * rolling[-1] + 0.35 * raw_pred, 2)
            else:
                pred = round(raw_pred, 2)
        else:
            pred = round(rolling[-1], 2)
        rolling.append(pred)
        if step in horizons:
            step_preds[step] = pred

    forecasts = []
    for h in horizons:
        pred = step_preds[h]
        band = round(std * (1.0 + 0.25 * (h ** 0.5)), 2)
        delta = round(pred - current, 2)
        delta_pct = round((delta / current) * 100.0, 2) if current else 0.0
        direction = "up" if delta > 0.5 else ("down" if delta < -0.5 else "steady")
        forecasts.append({
            "horizon_days": h,
            "label": "Tomorrow" if h == 1 else f"{h}-day forecast",
            "target_date": (last_date + timedelta(days=h)).isoformat(),
            "predicted_rate": pred,
            "lower_bound": round(max(0.0, pred - band), 2),
            "upper_bound": round(pred + band, 2),
            "delta": delta,
            "delta_pct": delta_pct,
            "direction": direction,
        })

    # Simple anomaly check (z-score of latest day-over-day move)
    anomaly_detected = False
    anomaly_note = None
    if len(values) >= 10:
        diffs = [values[i] - values[i - 1] for i in range(1, len(values))]
        mean_d = float(np.mean(diffs[:-1]))
        std_d = float(np.std(diffs[:-1])) or 1.0
        latest_d = diffs[-1]
        z = abs(latest_d - mean_d) / std_d
        if z >= 2.2:
            anomaly_detected = True
            anomaly_note = f"Unusual daily move detected ({latest_d:+.2f}, z-score {z:.1f}). Verify market reports."

    ma7 = float(np.mean(values[-7:])) if len(values) >= 7 else current
    demand = (
        "Firm near-term buying momentum (spot above 7-day average)."
        if current > ma7 * 1.01
        else (
            "Softening near-term pressure (spot below 7-day average)."
            if current < ma7 * 0.99
            else "Balanced demand around 7-day average."
        )
    )

    month = last_date.month
    if month in (11, 12, 1):
        seasonal = "Winter / year-end festival period typically supports higher broiler & egg demand."
    elif month in (4, 5, 6):
        seasonal = "Peak summer heat can increase bird mortality and tighten farm supply."
    else:
        seasonal = "Moderate seasonal demand; monitor maize/soya feed input trends."

    return {
        "model_name": bundle["model_name"],
        "baseline_mae": bundle["baseline_mae"],
        "model_mae": bundle["model_mae"],
        "forecasts": forecasts,
        "demand_analysis": demand,
        "seasonal_note": seasonal,
        "anomaly_detected": anomaly_detected,
        "anomaly_note": anomaly_note,
        "disclaimer": "Estimates only — include uncertainty ranges and are NOT guaranteed future prices.",
    }
