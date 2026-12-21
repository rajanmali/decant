from datetime import UTC, date, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import config, demo, sessions
from app.importer import DATA_DIR, import_rows, read_perfumes
from app.main import app
from app.models import ListEntry, LoginSession, User

TODAY = date(2026, 12, 13)


@pytest.fixture
def seeded(session: Session) -> None:
    """Import just the dataset rows the demo uses, so a mistyped id fails here."""
    wanted = {row[0] for row in demo.PERFUMES}
    rows = [row for row in read_perfumes(DATA_DIR / "perfumes.jsonl") if row["id"] in wanted]
    import_rows(session, rows, {}, {})
    demo.seed_demo(session, TODAY)
    session.commit()


@pytest.fixture
def visitor(client: TestClient, seeded: None) -> TestClient:
    """A browser that has pressed "try the demo"."""
    client.headers["origin"] = config.app_url()
    assert client.post("/api/auth/demo").status_code == 200
    return client


def test_a_visitor_sees_a_filled_account(visitor: TestClient) -> None:
    assert visitor.get("/api/auth/me").json()["is_demo"] is True
    assert len(visitor.get("/api/my/wheel").json()["items"]) == len(demo.PERFUMES)
    assert visitor.get("/api/my/lists").json()["items"]
    assert visitor.get("/api/my/wears").json()["total"] > 0


def writing_routes() -> list[tuple[str, str]]:
    """Every route under /api/my that changes something, so a new one is checked too."""
    return [
        (method.upper(), path.replace("{list_name}", "owned"))
        for path, methods in app.openapi()["paths"].items()
        if path.startswith("/api/my/")
        for method in methods
        if method != "get"
    ]


@pytest.mark.parametrize(("method", "path"), writing_routes())
def test_the_demo_account_cannot_change_anything(
    visitor: TestClient, method: str, path: str
) -> None:
    url = path.replace("{perfume_id}", "1").replace("{wear_id}", "1")
    response = visitor.request(method, url, json={})
    assert response.status_code == 403
    assert response.json() == {"detail": "The demo account is read only"}


def test_the_demo_can_be_signed_out_of(visitor: TestClient) -> None:
    assert visitor.post("/api/auth/signout").status_code == 204
    assert visitor.get("/api/my/wheel").status_code == 401


def test_there_may_be_no_demo_account(client: TestClient) -> None:
    client.headers["origin"] = config.app_url()
    assert client.post("/api/auth/demo").status_code == 404


def test_another_website_cannot_start_a_demo(client: TestClient, seeded: None) -> None:
    response = client.post("/api/auth/demo", headers={"origin": "https://example.com"})
    assert response.status_code == 403


def test_expired_demo_sessions_are_cleared(
    client: TestClient, session: Session, seeded: None
) -> None:
    user = session.scalars(select(User).where(User.is_demo)).one()
    old = datetime.now(UTC) - timedelta(minutes=1)
    session.add(LoginSession(token_hash=sessions.hashed("old"), user=user, expires_at=old))
    session.commit()

    client.headers["origin"] = config.app_url()
    client.post("/api/auth/demo")

    assert session.scalar(select(func.count()).select_from(LoginSession)) == 1


def test_seeding_again_does_not_duplicate(session: Session, seeded: None) -> None:
    before = session.scalar(select(func.count()).select_from(ListEntry))
    demo.seed_demo(session, TODAY)
    session.commit()
    assert session.scalar(select(func.count()).select_from(ListEntry)) == before
    assert session.scalar(select(func.count()).select_from(User)) == 1


def test_the_demo_is_called_demo_and_cannot_rename(visitor: TestClient) -> None:
    assert visitor.get("/api/auth/me").json()["username"] == "demo-user"

    response = visitor.patch("/api/my/account", json={"username": "mine"})

    assert response.status_code == 403
