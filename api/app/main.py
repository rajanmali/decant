"""Entry point of the API. Run locally with: uv run uvicorn app.main:app --reload"""

from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel

from app import perfumes

# Everything lives under /api so the web app can forward one path prefix here.
app = FastAPI(title="Decant API", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.include_router(perfumes.router)


class Health(BaseModel):
    status: Literal["ok"]


@app.get("/api/health")
def health() -> Health:
    """Say the process is up. It does not check the database yet."""
    return Health(status="ok")
