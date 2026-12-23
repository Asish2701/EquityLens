import importlib
import sys
from pathlib import Path

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from stock_future_analysis.features import build_features


def test_build_features_smoke():
    df = pd.DataFrame(
        {
            "date": pd.date_range("2020-01-01", periods=30, freq="D"),
            "open": range(30),
            "high": range(1, 31),
            "low": range(30),
            "close": range(30),
            "adj_close": range(30),
            "volume": range(100, 130),
        }
    )
    X, y, full = build_features(df, horizon_days=5)
    assert not X.empty
    assert len(X) == len(y)
    assert "target" in full.columns


def test_vercel_entrypoint_exports_app():
    module = importlib.import_module("api.index")
    assert hasattr(module, "app")


def test_vercel_forecast_entrypoint():
    module = importlib.import_module("api.forecast")
    assert any(
        route.path == "/api/forecast" and "GET" in route.methods
        for route in module.app.routes
    )

def test_latest_session_is_reserved_for_prediction():
    from stock_future_analysis.features import latest_features

    dates = pd.bdate_range("2025-01-01", periods=40)
    frame = pd.DataFrame({"date": dates, **{
        field: range(1, 41) for field in ("open", "high", "low", "close", "adj_close", "volume")
    }})
    X, y, rows = build_features(frame, 5)
    assert X.iloc[-1].close == 35
    assert y.iloc[-1] == 40
    assert rows.iloc[-1].target_date == dates[-1]
    assert latest_features(frame).iloc[0].close == 40
