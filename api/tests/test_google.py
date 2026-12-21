from collections.abc import Iterator
from urllib.parse import parse_qs, urlsplit

import httpx2
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_session
from app.google import challenge
from app.main import app
from app.models import User

HOME = "http://localhost:3000/"
FAILED = "http://localhost:3000/sign-in?error=google"


@pytest.fixture
def client(session: Session, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.delenv("APP_URL", raising=False)
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-id")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "test-secret")
    app.dependency_overrides[get_session] = lambda: session
    yield TestClient(app, follow_redirects=False)
    app.dependency_overrides.clear()


class FakeGoogle:
    """Stands in for Google's two endpoints and records what we sent."""

    def __init__(self) -> None:
        self.profile = {"email": "Person@Example.com", "email_verified": True, "name": "Person"}
        self.status = 200
        self.sent: dict[str, str] = {}

    def post(self, url: str, data: dict[str, str], **kwargs: object) -> httpx2.Response:
        self.sent = data
        request = httpx2.Request("POST", url)
        return httpx2.Response(self.status, json={"access_token": "t"}, request=request)

    def get(self, url: str, **kwargs: object) -> httpx2.Response:
        return httpx2.Response(200, json=self.profile, request=httpx2.Request("GET", url))


@pytest.fixture
def google(monkeypatch: pytest.MonkeyPatch) -> FakeGoogle:
    fake = FakeGoogle()
    monkeypatch.setattr(httpx2, "post", fake.post)
    monkeypatch.setattr(httpx2, "get", fake.get)
    return fake


def begin(client: TestClient) -> dict[str, str]:
    """Press the button: returns what we asked Google for."""
    response = client.get("/api/auth/google/start")
    assert response.status_code == 303
    query = parse_qs(urlsplit(response.headers["location"]).query)
    return {key: values[0] for key, values in query.items()}


def come_back(client: TestClient, **params: str) -> str:
    response = client.get("/api/auth/google/callback", params=params)
    assert response.status_code == 303
    return response.headers["location"]


def test_signs_in(client: TestClient, session: Session, google: FakeGoogle) -> None:
    asked = begin(client)
    assert asked["redirect_uri"] == "http://localhost:3000/api/auth/google/callback"
    assert asked["code_challenge_method"] == "S256"

    assert come_back(client, code="abc", state=asked["state"]) == HOME

    # The verifier we send back is the one whose hash Google was given.
    assert challenge(google.sent["code_verifier"]) == asked["code_challenge"]
    assert client.get("/api/auth/me").json() == {
        "email": "person@example.com",
        "username": "person",
        "display_name": "Person",
        "is_demo": False,
    }


def test_uses_the_account_the_email_link_made(
    client: TestClient, session: Session, google: FakeGoogle
) -> None:
    session.add(User(email="person@example.com"))
    session.commit()

    come_back(client, code="abc", state=begin(client)["state"])

    assert session.scalars(select(User)).one().display_name == "Person"


@pytest.mark.parametrize("state", ["wrong", "", "ünicode"])
def test_refuses_a_state_it_did_not_issue(
    client: TestClient, google: FakeGoogle, state: str
) -> None:
    begin(client)

    assert come_back(client, code="abc", state=state) == FAILED
    assert google.sent == {}


def test_refuses_a_browser_that_did_not_start(client: TestClient, google: FakeGoogle) -> None:
    assert come_back(client, code="abc", state="anything") == FAILED


def test_handles_the_visitor_cancelling(client: TestClient, google: FakeGoogle) -> None:
    assert come_back(client, error="access_denied", state=begin(client)["state"]) == FAILED


def test_refuses_an_unconfirmed_address(
    client: TestClient, session: Session, google: FakeGoogle
) -> None:
    google.profile["email_verified"] = False

    assert come_back(client, code="abc", state=begin(client)["state"]) == FAILED
    assert session.scalars(select(User)).all() == []


def test_handles_google_refusing_the_code(client: TestClient, google: FakeGoogle) -> None:
    google.status = 400

    assert come_back(client, code="abc", state=begin(client)["state"]) == FAILED


def test_says_when_google_is_not_set_up(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("GOOGLE_CLIENT_ID")

    assert client.get("/api/auth/google/start").status_code == 503
