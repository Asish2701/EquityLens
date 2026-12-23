from __future__ import annotations

import numpy as np
import pandas as pd


def feature_rows(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    df = df.sort_values("date").copy()
    numeric_cols = ["open", "high", "low", "close", "adj_close", "volume"]
    for col in numeric_cols:
        df[col] = pd.to_numeric(df[col], errors="coerce")
    df["return_1d"] = df["close"].pct_change()
    safe_close = df["close"].clip(lower=1e-9)
    df["log_return_1d"] = np.log(safe_close).diff()
    df["ma_5"] = df["close"].rolling(5).mean()
    df["ma_10"] = df["close"].rolling(10).mean()
    df["ma_20"] = df["close"].rolling(20).mean()
    df["vol_5"] = df["close"].rolling(5).std()
    df["vol_10"] = df["close"].rolling(10).std()
    df["volume_change"] = df["volume"].pct_change()

    df = df.replace([np.inf, -np.inf], np.nan).reset_index(drop=True)

    feature_cols = [
        "open",
        "high",
        "low",
        "close",
        "adj_close",
        "volume",
        "return_1d",
        "log_return_1d",
        "ma_5",
        "ma_10",
        "ma_20",
        "vol_5",
        "vol_10",
        "volume_change",
    ]

    return df[feature_cols], df


def build_features(df: pd.DataFrame, horizon_days: int) -> tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    if horizon_days < 1:
        raise ValueError("Forecast horizon must be positive")
    X, rows = feature_rows(df)
    rows["target"] = rows["close"].shift(-horizon_days)
    rows["target_date"] = rows["date"].shift(-horizon_days)
    valid = X.notna().all(axis=1) & rows["target"].notna()
    full = rows.loc[valid].reset_index(drop=True)
    return full[X.columns], full["target"], full


def latest_features(df: pd.DataFrame) -> pd.DataFrame:
    X, _ = feature_rows(df)
    latest = X.tail(1)
    if latest.empty or latest.isna().any().any():
        raise ValueError("Latest session has insufficient price or volume history")
    return latest
