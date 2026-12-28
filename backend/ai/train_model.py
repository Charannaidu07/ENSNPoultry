"""Train & evaluate RandomForest + Ridge baseline forecasting models on historical poultry rates.

Compares every model against a naive persistence baseline (tomorrow = today)
before outputting estimates with uncertainty ranges.
"""
from typing import Dict, List, Tuple
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error


def build_lag_features(values: List[float], lags: int = 7) -> Tuple[np.ndarray, np.ndarray]:
    X, y = [], []
    for i in range(lags, len(values)):
        window = values[i - lags : i]
        ma3 = float(np.mean(window[-3:]))
        ma7 = float(np.mean(window))
        slope = window[-1] - window[0]
        X.append(window + [ma3, ma7, slope])
        y.append(values[i])
    return np.array(X, dtype=float), np.array(y, dtype=float)


def train_and_evaluate(values: List[float], lags: int = 7) -> Dict:
    """Train RandomForest on lag features and benchmark against naive last-value baseline."""
    if len(values) < lags + 10:
        last_val = values[-1] if values else 0.0
        return {
            "model": None,
            "model_name": "Persistence Baseline (insufficient history)",
            "baseline_mae": 0.0,
            "model_mae": 0.0,
            "residual_std": round(last_val * 0.03, 2),
        }

    X, y = build_lag_features(values, lags=lags)
    split = max(1, int(len(X) * 0.8))
    X_train, y_train = X[:split], y[:split]
    X_test, y_test = X[split:], y[split:]

    baseline_preds = X_test[:, -4]  # lag-1 value (last element of window)
    baseline_mae = float(mean_absolute_error(y_test, baseline_preds))

    model = RandomForestRegressor(n_estimators=80, max_depth=6, random_state=42)
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    model_mae = float(mean_absolute_error(y_test, preds))
    residuals = y_test - preds
    residual_std = float(np.std(residuals)) if len(residuals) > 1 else model_mae

    return {
        "model": model,
        "model_name": "RandomForestRegressor (lag-7 + MA)",
        "baseline_mae": round(baseline_mae, 2),
        "model_mae": round(model_mae, 2),
        "residual_std": max(round(residual_std, 2), 1.0),
    }
