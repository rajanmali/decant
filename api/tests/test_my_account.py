from datetime import UTC, datetime, timedelta
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import config, sessions
from app.db import Base
from app.models import LoginToken, Note, User
from tests.test_lists import dataset_perfume, put
from tests.test_my_perfumes import add, sign_in

URL = "/api/my/account"
ORIGIN = {"origin": config.app_url()}


def delete_account(client: TestClient) -> Any:
    return client.delete(URL, headers=ORIGIN)


def row_counts(session: Session) -> dict[str, int]:
    return {
        table.name: session.scalar(select(func.count()).select_from(table)) or 0
        for table in Base.metadata.sorted_tables
    }


def use_everything(client: TestClient, session: Session, email: str, dataset_id: int) -> None:
    """Sign in and leave something behind in every table that holds user data."""
    sign_in(client, session, email)
    pyramid = {"top": [f"Note of {email}"]}
    own_id = add(client, house=f"House of {email}", pyramid=pyramid).json()["id"]
    for perfume_id in (dataset_id, own_id):
        assert put(client, "owned", perfume_id) == 204
        details = {"format": "bottle", "rating": 4, "note": "Mine", "occasions": ["work"]}
        url = f"/api/my/perfumes/{perfume_id}/details"
        assert client.patch(url, json=details, headers=ORIGIN).status_code == 200
        wear = {"perfume_id": perfume_id, "worn_on": "2026-03-02"}
        assert client.post("/api/my/wears", json=wear, headers=ORIGIN).status_code == 201
    now = datetime.now(UTC)
    session.add(
        LoginToken(
            token_hash=sessions.hashed(email),
            email=email,
            created_at=now,
            expires_at=now + timedelta(minutes=15),
        )
    )
    session.commit()


def test_everything_of_theirs_goes_and_nothing_else(client: TestClient, session: Session) -> None:
    dataset_id = dataset_perfume(session)
    use_everything(client, session, "stays@example.com", dataset_id)
    before = row_counts(session)
    use_everything(client, session, "goes@example.com", dataset_id)
    during = row_counts(session)
    # The second user added to every table, so the check below means something.
    # A new table fails here until use_everything() covers it.
    unchanged = {name for name in before if during[name] == before[name]}
    assert unchanged == set()

    assert delete_account(client).status_code == 204

    assert row_counts(session) == before
    assert session.scalars(select(User.email)).all() == ["stays@example.com"]


def test_notes_only_they_used_are_removed(client: TestClient, session: Session) -> None:
    dataset_perfume(session)
    dataset_notes = set(session.scalars(select(Note.name)))
    shared = next(iter(dataset_notes))
    sign_in(client, session, "stays@example.com")
    add(client, pyramid={"top": ["Kept by another"]})
    sign_in(client, session, "goes@example.com")
    add(client, pyramid={"top": [shared, "Kept by another", "Only mine"]})

    assert delete_account(client).status_code == 204

    assert set(session.scalars(select(Note.name))) == dataset_notes | {"Kept by another"}


def test_signed_out_afterwards(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    cookie = dict(client.cookies)

    response = delete_account(client)

    assert response.headers["set-cookie"].startswith(f'{sessions.COOKIE}=""')
    client.cookies.update(cookie)  # even a copy of the old cookie is now worthless
    assert client.get("/api/auth/me").status_code == 401


def test_needs_a_signed_in_user_on_our_own_site(client: TestClient, session: Session) -> None:
    assert delete_account(client).status_code == 401

    sign_in(client, session, "a@example.com")

    assert client.delete(URL, headers={"origin": "https://evil.example"}).status_code == 403
    assert client.delete(URL).status_code == 403
    assert session.scalars(select(User.email)).all() == ["a@example.com"]
