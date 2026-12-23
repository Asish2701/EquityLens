from urllib.error import HTTPError, URLError

from fastapi import HTTPException, Query, Response

from api.index import app
from src.stock_future_analysis.dashboard import forecast, history


@app.get("/api/prediction")
def predict(response: Response, symbol: str = Query(pattern=r"^[A-Z0-9][A-Z0-9&-]{0,24}$")):
    try:
        result = forecast(symbol, *history(symbol))
    except HTTPError as exc:
        raise HTTPException(404 if exc.code == 404 else 502, "Price history unavailable") from exc
    except (URLError, TimeoutError, KeyError, IndexError, TypeError) as exc:
        raise HTTPException(502, "Price history unavailable") from exc
    except ValueError as exc:
        raise HTTPException(422, "Incomplete price history") from exc
    response.headers["Cache-Control"] = "public, max-age=300, s-maxage=3600"
    return result
