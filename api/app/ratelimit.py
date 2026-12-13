"""How often one visitor may call some routes. The limits are listed in SECURITY.md.

The counts are kept in memory. That is enough for one API process on one server: they
reset on a restart, and would have to move to a shared store if there were more processes.
"""

from collections import deque
from datetime import timedelta
from math import ceil
from threading import Lock
from time import monotonic

from fastapi import HTTPException, Request


class RateLimit:
    """Allow `limit` calls for each key in any stretch of time as long as `window`."""

    def __init__(self, limit: int, window: timedelta, message: str) -> None:
        self.limit = limit
        self.window = window.total_seconds()
        self.message = message
        self.calls: dict[str, deque[float]] = {}  # key -> times of recent calls, oldest first
        self.next_sweep = 0.0
        self.lock = Lock()  # FastAPI runs requests on several threads

    def check(self, key: str) -> None:
        """Count one call, or answer 429 if this key has had its share."""
        with self.lock:
            now = monotonic()
            self._forget_quiet_keys(now)
            times = self.calls.setdefault(key, deque())
            while times and times[0] <= now - self.window:
                times.popleft()
            if len(times) >= self.limit:
                wait = ceil(times[0] + self.window - now)
                raise HTTPException(
                    status_code=429, detail=self.message, headers={"Retry-After": str(wait)}
                )
            times.append(now)  # refused calls are not counted

    def _forget_quiet_keys(self, now: float) -> None:
        # Once per window, drop visitors who have gone, so memory does not keep growing.
        if now < self.next_sweep:
            return
        self.next_sweep = now + self.window
        quiet = [key for key, times in self.calls.items() if times[-1] <= now - self.window]
        for key in quiet:
            del self.calls[key]

    def reset(self) -> None:
        with self.lock:
            self.calls.clear()


searches = RateLimit(60, timedelta(minutes=1), "Too many searches. Try again in a minute.")
writes = RateLimit(30, timedelta(minutes=1), "Too many changes. Try again in a minute.")
sign_in_links = RateLimit(5, timedelta(minutes=15), "Too many links requested. Try again later.")


def client_ip(request: Request) -> str:
    """The visitor's address, as told by the proxy in front.

    Caddy replaces any X-Forwarded-For a visitor sends with the real address, and the API
    has no public port, so the last entry can be trusted.
    """
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "unknown"
