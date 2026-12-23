"""Expose the shared FastAPI app at /api/forecast on Vercel."""

from api.index import app

__all__ = ["app"]
