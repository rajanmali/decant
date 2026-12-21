from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import auth
from app.db import get_session
from app.email import EmailNotSent
from app.main import app
from app.models import LoginSession, LoginToken, User

ORIGIN = {"origin": "http://localhost:3000"}
EMAIL = "person@example.com"


@pytest.fixture
def client(session: Session, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.delenv("APP_URL", raising=False)
    app.dependency_overrides[get_session] = lambda: session
    yield TestClient(app, headers=ORIGIN)
    app.dependency_overrides.clear()


@pytest.fixture
def outbox(monkeypatch: pytest.MonkeyPatch) -> list[tuple[str, str]]:
    """Catch emails instead of sending them."""
    sent: list[tuple[str, str]] = []
    monkeypatch.setattr(auth, "send_sign_in_link", lambda to, link: sent.append((to, link)))
    return sent


def request_token(client: TestClient, outbox: list[tuple[str, str]], email: str = EMAIL) -> str:
    assert client.post("/api/auth/email", json={"email": email}).status_code == 202
    return outbox[-1][1].split("#token=")[1]


def verify(client: TestClient, token: str) -> int:
    return client.post("/api/auth/email/verify", json={"token": token}).status_code


def count(session: Session, model: type) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def test_signs_in_then_out(
    client: TestClient, session: Session, outbox: list[tuple[str, str]]
) -> None:
    assert client.get("/api/auth/me").status_code == 401

    token = request_token(client, outbox, "Person@Example.com")
    response = client.post("/api/auth/email/verify", json={"token": token})

    assert response.json() == {
        "email": EMAIL,
        "username": "person",
        "display_name": None,
        "is_demo": False,
    }
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    assert client.get("/api/auth/me").json()["email"] == EMAIL

    assert client.post("/api/auth/signout").status_code == 204
    assert client.get("/api/auth/me").status_code == 401
    assert count(session, LoginSession) == 0


def test_stores_only_hashes(
    client: TestClient, session: Session, outbox: list[tuple[str, str]]
) -> None:
    token = request_token(client, outbox)
    verify(client, token)

    assert session.scalars(select(LoginToken.token_hash)).one() != token
    assert (
        session.scalars(select(LoginSession.token_hash)).one() != client.cookies["decant_session"]
    )


def test_a_link_works_once(
    client: TestClient, session: Session, outbox: list[tuple[str, str]]
) -> None:
    token = request_token(client, outbox)

    assert verify(client, token) == 200
    assert verify(client, token) == 400
    assert verify(client, "made-up") == 400


def test_a_link_expires(
    client: TestClient, session: Session, outbox: list[tuple[str, str]]
) -> None:
    token = request_token(client, outbox)
    session.scalars(select(LoginToken)).one().expires_at = datetime.now(UTC) - timedelta(seconds=1)
    session.commit()

    assert verify(client, token) == 400
    assert count(session, User) == 0


def test_signing_in_again_reuses_the_account(
    client: TestClient, session: Session, outbox: list[tuple[str, str]]
) -> None:
    verify(client, request_token(client, outbox))
    verify(client, request_token(client, outbox))

    assert count(session, User) == 1


def test_an_expired_session_is_signed_out(
    client: TestClient, session: Session, outbox: list[tuple[str, str]]
) -> None:
    verify(client, request_token(client, outbox))
    session.scalars(select(LoginSession)).one().expires_at = datetime.now(UTC)
    session.commit()

    assert client.get("/api/auth/me").status_code == 401


def test_limits_links_per_address(client: TestClient, outbox: list[tuple[str, str]]) -> None:
    for _ in range(5):
        request_token(client, outbox)

    # From another machine, so it is the limit for this email address that answers.
    client.headers["x-forwarded-for"] = "203.0.113.9"
    assert client.post("/api/auth/email", json={"email": EMAIL}).status_code == 429
    request_token(client, outbox, "someone.else@example.com")


def test_says_when_the_email_cannot_be_sent(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def fail(to: str, link: str) -> None:
        raise EmailNotSent

    monkeypatch.setattr(auth, "send_sign_in_link", fail)

    assert client.post("/api/auth/email", json={"email": EMAIL}).status_code == 502


@pytest.mark.parametrize("body", [{"email": "not-an-email"}, {"email": EMAIL, "admin": True}])
def test_rejects_bad_requests(client: TestClient, body: dict[str, object]) -> None:
    assert client.post("/api/auth/email", json=body).status_code == 422


@pytest.mark.parametrize("headers", [{"origin": "https://evil.example"}, {"origin": ""}])
def test_refuses_changes_from_other_sites(
    client: TestClient, outbox: list[tuple[str, str]], headers: dict[str, str]
) -> None:
    response = client.post("/api/auth/email", json={"email": EMAIL}, headers=headers)

    assert response.status_code == 403
    assert outbox == []
