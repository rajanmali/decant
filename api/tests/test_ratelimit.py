from datetime import timedelta

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import ratelimit
from tests.test_my_perfumes import sign_in

ORIGIN = {"origin": "http://localhost:3000"}


def visitor(address: str) -> dict[str, str]:
    return {"x-forwarded-for": address}


def test_allows_again_once_the_window_has_passed(monkeypatch: pytest.MonkeyPatch) -> None:
    now = 100.0
    monkeypatch.setattr(ratelimit, "monotonic", lambda: now)
    limit = ratelimit.RateLimit(2, timedelta(seconds=60), "Slow down")
    limit.check("a")
    limit.check("a")
    now = 130.0
    with pytest.raises(HTTPException) as refused:
        limit.check("a")
    assert refused.value.status_code == 429
    assert refused.value.headers == {"Retry-After": "30"}

    now = 160.0
    limit.check("a")


def test_forgets_visitors_who_have_gone(monkeypatch: pytest.MonkeyPatch) -> None:
    now = 100.0
    monkeypatch.setattr(ratelimit, "monotonic", lambda: now)
    limit = ratelimit.RateLimit(2, timedelta(seconds=60), "Slow down")
    limit.check("a")
    now = 200.0
    limit.check("b")

    assert list(limit.calls) == ["b"]


def test_limits_searches_for_each_address(client: TestClient) -> None:
    for _ in range(60):
        assert client.get("/api/perfumes", headers=visitor("203.0.113.1")).status_code == 200

    assert client.get("/api/perfumes", headers=visitor("203.0.113.1")).status_code == 429
    assert client.get("/api/perfumes", headers=visitor("203.0.113.2")).status_code == 200


def test_trusts_only_the_address_the_proxy_added(client: TestClient) -> None:
    # A visitor can put anything in front of the last entry.
    for number in range(60):
        forged = visitor(f"198.51.100.{number}, 203.0.113.1")
        assert client.get("/api/perfumes", headers=forged).status_code == 200

    assert client.get("/api/perfumes", headers=visitor("203.0.113.1")).status_code == 429


def test_limits_writes_for_each_user(client: TestClient, session: Session) -> None:
    sign_in(client, session, "one@example.com")
    for _ in range(30):
        assert client.delete("/api/my/lists/owned/1", headers=ORIGIN).status_code == 204

    assert client.delete("/api/my/lists/owned/1", headers=ORIGIN).status_code == 429
    assert client.get("/api/my/lists").status_code == 200  # reading is not limited

    sign_in(client, session, "two@example.com")
    assert client.delete("/api/my/lists/owned/1", headers=ORIGIN).status_code == 204


def test_limits_sign_in_links_for_each_address(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr("app.auth.send_sign_in_link", lambda email, link: None)
    headers = {**ORIGIN, **visitor("203.0.113.1")}

    def ask(number: int) -> int:
        body = {"email": f"person{number}@example.com"}
        return client.post("/api/auth/email", json=body, headers=headers).status_code

    assert [ask(number) for number in range(6)] == [202] * 5 + [429]
