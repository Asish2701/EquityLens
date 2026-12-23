"""Five-session forecasts for NSE equities, using completed daily bars."""
from datetime import datetime, timedelta, timezone
import json
from urllib.parse import quote
from urllib.request import Request, urlopen

import pandas as pd

from .features import build_features, latest_features
from .model import train_model

IST = timezone(timedelta(hours=5, minutes=30))
HORIZON = 5
HOLDOUT = 60


def history(symbol):
    ticker = quote(symbol, safe="") + ".NS"
    request = Request(
        f"https://query1.finance.yahoo.com/v8/finance/chart/{ticker}?interval=1d&range=2y",
        headers={"User-Agent": "Mozilla/5.0"},
    )
    with urlopen(request, timeout=10) as response:
        data = json.load(response)["chart"]["result"][0]
    meta = data["meta"]
    if meta["currency"] != "INR" or meta["symbol"].upper() != symbol + ".NS":
        raise ValueError("Unexpected instrument")
    bars = pd.DataFrame(data["indicators"]["quote"][0])
    bars["date"] = pd.to_datetime(data["timestamp"], unit="s", utc=True).tz_convert(IST).date
    bars["adj_close"] = data["indicators"]["adjclose"][0]["adjclose"]
    now = datetime.now(IST)
    # Allow time for publication of the closing auction.
    if now.hour < 16:
        bars = bars[bars.date < now.date()]
    bars = bars.drop_duplicates("date", keep="last").dropna(subset=["close"])
    return meta.get("longName") or meta.get("shortName") or symbol, bars


def forecast(symbol, name, bars):
    X, y, rows = build_features(bars, HORIZON)
    if len(X) < HOLDOUT + HORIZON + 60:
        raise ValueError("Not enough trading history")
    test = X.tail(HOLDOUT)
    train = rows.target_date < rows.date.iloc[-HOLDOUT]
    backtest = train_model(X[train], y[train], 42)
    error = (backtest.predict(test) - y.tail(HOLDOUT)).abs().mean()
    baseline = (test.close - y.tail(HOLDOUT)).abs().mean()
    model = train_model(X, y, 42)
    prediction = model.predict(latest_features(bars))[0]
    return {
        "symbol": symbol,
        "name": name,
        "prediction": round(float(prediction), 2),
        "error": round(float(error), 2),
        "baseline": round(float(baseline), 2),
        "sessions": HOLDOUT,
        "prices": [[str(row.date)[:10], round(float(row.close), 2)]
                   for row in bars.tail(253).itertuples()],
    }
