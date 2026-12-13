"""Entry point of the API. Run locally with: uv run uvicorn app.main:app --reload"""

from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel

from app import auth, details, google, lists, my_account, my_perfumes, my_wheel, perfumes, wears
from app.csrf import require_own_origin

# Everything lives under /api so the web app can forward one path prefix here.
app = FastAPI(title="Decant API", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.middleware("http")(require_own_origin)
app.include_router(auth.router)
app.include_router(details.router)
app.include_router(google.router)
app.include_router(lists.router)
app.include_router(my_account.router)
app.include_router(my_perfumes.router)
app.include_router(my_wheel.router)
app.include_router(perfumes.router)
app.include_router(wears.router)


class Health(BaseModel):
    status: Literal["ok"]


@app.get("/api/health")
def health() -> Health:
    """Say the process is up. It does not check the database yet."""
    return Health(status="ok")
