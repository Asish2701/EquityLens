# Stock Future analysis and prediction

A lightweight Python project to fetch market data, engineer features, and predict next-week close prices.

## Setup

1. Create and activate a virtual environment.
2. Install dependencies:

```
pip install -r requirements.txt
```

3. Install the package in editable mode:

```
pip install -e .
```

## Usage

Fetch data:

```
python -m stock_future_analysis fetch --ticker AAPL --start 2015-01-01
```

Train and evaluate:

```
python -m stock_future_analysis train --ticker AAPL --start 2015-01-01
```

Train, evaluate, and forecast the next-week close:

```
python -m stock_future_analysis run --ticker AAPL --start 2015-01-01
```

## Live API (IndianAPI)

The frontend can fetch live forecast data through a local FastAPI proxy that keeps your API key
server-side. For local development, you can place the key in a `.env` file; on Vercel, set the
environment variable in the dashboard.

1. Create a `.env` file in the project root or set the API key in your shell:

```
INDIANAPI_KEY=your_key_here
```

2. Install backend dependencies (included in requirements.txt):

```
pip install -r requirements.txt
```

3. Run the API server:

```
python -m uvicorn stock_future_analysis.api:app --reload --port 8000
```

The API exposes:

```
GET /api/forecast?stock_id=TATASTEEL
```

Outputs are saved to:
- data/raw/ for downloaded CSVs
- models/ for trained models
- reports/ for metrics and charts

## Deployment

The app can run as a single Vercel deployment with the React frontend and a Python `/api/forecast` endpoint on the same domain. For deployment, set these environment variables:

- `INDIANAPI_KEY` for the Python proxy function.
- `FRONTEND_ORIGINS` or `CORS_ORIGINS` if you also run the local FastAPI app.
- `VITE_API_BASE_URL` only if you want the frontend to point to a separate backend URL.

Typical flow for Vercel:

1. Import the repository into Vercel.
2. Keep the project root at the repository root.
3. Set `INDIANAPI_KEY` in the Vercel project settings.
4. Leave `VITE_API_BASE_URL` unset to use the same-origin `/api/forecast` function, or set it to an external backend URL if you deploy the API elsewhere.
5. Use the Other framework preset. [vercel.json](vercel.json) runs `cd frontend && npm ci && npm run build` and publishes `frontend/dist`.

Vercel serves the health check at [`/api`](api/index.py) and the forecast endpoint at [`/api/forecast`](api/forecast.py). Both use the same FastAPI app.

## Notes

Predictions are experimental and for educational use only. This is not financial advice.
