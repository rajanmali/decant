"""Stop other websites from making changes with a visitor's cookie."""

from collections.abc import Awaitable, Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse

from app import config

SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}


async def require_own_origin(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    # Browsers say which site a request came from, and pages cannot fake it.
    if request.method not in SAFE_METHODS and request.headers.get("origin") != config.app_url():
        return JSONResponse({"detail": "Cross-site request refused"}, status_code=403)
    return await call_next(request)
