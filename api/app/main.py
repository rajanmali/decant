"""Entry point of the API. Run locally with: uv run uvicorn app.main:app --reload"""

from typing import Literal

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app import (
    auth,
    details,
    google,
    lists,
    monitoring,
    my_account,
    my_gaps,
    my_perfumes,
    my_recommendations,
    my_wheel,
    perfumes,
    wears,
)
from app.csrf import require_own_origin

monitoring.start()

# Everything lives under /api so the web app can forward one path prefix here.
app = FastAPI(title="Decant API", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.middleware("http")(require_own_origin)
app.include_router(auth.router)
app.include_router(details.router)
app.include_router(google.router)
app.include_router(lists.router)
app.include_router(my_account.router)
app.include_router(my_perfumes.router)
app.include_router(my_gaps.router)
app.include_router(my_recommendations.router)
app.include_router(my_wheel.router)
app.include_router(perfumes.router)
app.include_router(wears.router)


@app.exception_handler(RequestValidationError)
async def invalid_input(request: Request, error: RequestValidationError) -> JSONResponse:
    """Say what was wrong without repeating what was sent.

    FastAPI echoes the value by default, and NaN or Infinity cannot be written as JSON,
    so refusing one crashed with a 500.
    """
    detail = [{key: item[key] for key in ("type", "loc", "msg")} for item in error.errors()]
    return JSONResponse({"detail": detail}, status_code=422)


class Health(BaseModel):
    status: Literal["ok"]


@app.get("/api/health")
def health() -> Health:
    """Say the process is up. It does not check the database yet."""
    return Health(status="ok")
