from collections.abc import Callable
from typing import Any

import pytest
from fastapi import Response
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import config, sessions
from app.importer import import_rows
from app.models import House, Note, Perfume, User
from tests.test_importer import row

MINE = {"name": "Corner Shop Oud", "house": "Tiny House", "wheel_family": "Woody Amber"}


def sign_in(client: TestClient, session: Session, email: str) -> User:
    """Make an account and give the client its cookie, replacing anyone else's."""
    user = User(email=email)
    session.add(user)
    response = Response()
    sessions.start(session, user, response)
    session.commit()
    value = response.headers["set-cookie"].split(";")[0].split("=", 1)[1]
    client.cookies.clear()
    client.cookies.set(sessions.COOKIE, value)
    return user


def add(client: TestClient, **changes: Any) -> Any:
    return client.post(
        "/api/my/perfumes", json=MINE | changes, headers={"origin": config.app_url()}
    )


def test_the_owner_can_find_and_open_it(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    pyramid = {"top": ["bergamot", "BERGAMOT"], "base": ["  oud   wood "]}

    created = add(client, pyramid=pyramid)

    assert created.status_code == 201
    body = client.get(f"/api/perfumes/{created.json()['id']}").json()
    assert (body["name"], body["house"], body["mine"]) == ("Corner Shop Oud", "Tiny House", True)
    assert [note["name"] for note in body["pyramid"]["top"]] == ["Bergamot"]
    assert [note["name"] for note in body["pyramid"]["base"]] == ["Oud wood"]
    assert client.get("/api/perfumes", params={"q": "corner shop"}).json()["total"] == 1


@pytest.mark.parametrize("viewer", ["b@example.com", None])
def test_nobody_else_can_see_it(client: TestClient, session: Session, viewer: str | None) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]

    client.cookies.clear()
    if viewer:
        sign_in(client, session, viewer)

    assert client.get(f"/api/perfumes/{perfume_id}").status_code == 404
    for q in ("", "corner shop", "tiny house"):
        assert client.get("/api/perfumes", params={"q": q}).json()["total"] == 0


def test_each_user_gets_their_own_house(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    add(client, house="TINY house")
    sign_in(client, session, "b@example.com")

    assert add(client, house="Tiny House").json()["house"] == "Tiny House"
    assert add(client, house="tiny house").json()["house"] == "Tiny House"  # reused
    assert session.scalar(select(func.count()).select_from(House)) == 2


def test_uses_the_dataset_house_and_note(client: TestClient, session: Session) -> None:
    session.add_all([House(name="Hermès", country="France"), Note(name="Oud Wood")])
    sign_in(client, session, "a@example.com")

    body = add(client, house="hermes", pyramid={"base": ["oud wood"]}).json()

    assert (body["house"], body["house_country"]) == ("Hermès", "France")
    assert body["pyramid"]["base"][0]["name"] == "Oud Wood"


def test_importing_leaves_own_perfumes_alone(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    add(client, name="Test Scent", house="Test House")

    import_rows(session, [row()], {"test house": "France"}, {})
    session.commit()

    perfumes = session.scalars(select(Perfume).order_by(Perfume.id)).all()
    assert [(p.owner_id is None, p.house.country) for p in perfumes] == [
        (False, None),
        (True, "France"),
    ]


def test_deleting_an_account_deletes_its_perfumes(client: TestClient, session: Session) -> None:
    user = sign_in(client, session, "a@example.com")
    add(client, pyramid={"top": ["Lemon"]})

    session.delete(user)
    session.commit()

    assert session.scalar(select(func.count()).select_from(Perfume)) == 0
    assert session.scalar(select(func.count()).select_from(House)) == 0


def test_needs_a_signed_in_user(client: TestClient) -> None:
    assert add(client).status_code == 401


@pytest.mark.parametrize(
    "changes",
    [
        {"name": "  "},
        {"house": "a" * 101},
        {"name": "nul\x00byte"},
        {"wheel_family": "Leather"},
        {"owner_id": 1},
        {"pyramid": {"top": ["x"] * 21}},
        {"pyramid": {"middle": []}},
    ],
)
def test_rejects_bad_input(client: TestClient, session: Session, changes: dict[str, Any]) -> None:
    sign_in(client, session, "a@example.com")

    assert add(client, **changes).status_code == 422


def change(client: TestClient, perfume_id: int, **changes: Any) -> Any:
    return client.put(
        f"/api/my/perfumes/{perfume_id}",
        json=MINE | changes,
        headers={"origin": config.app_url()},
    )


def remove(client: TestClient, perfume_id: int) -> Any:
    return client.delete(f"/api/my/perfumes/{perfume_id}", headers={"origin": config.app_url()})


def test_the_owner_can_change_it(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client, pyramid={"top": ["Lemon", "Fig"]}).json()["id"]

    body = change(
        client, perfume_id, name="Renamed", house="tiny house", pyramid={"top": ["fig"]}
    ).json()

    assert (body["name"], body["house"]) == ("Renamed", "tiny house")
    assert [note["name"] for note in body["pyramid"]["top"]] == ["Fig"]
    assert session.scalars(select(Note.name)).all() == ["Fig"]


def test_deleting_removes_what_only_it_used(client: TestClient, session: Session) -> None:
    session.add(House(name="Creed"))
    sign_in(client, session, "a@example.com")
    first = add(client, pyramid={"top": ["Lemon", "Fig"]}).json()["id"]
    add(client, name="Second", pyramid={"top": ["Fig"]})
    other = add(client, house="Creed").json()["id"]

    assert remove(client, first).status_code == 204
    assert remove(client, other).status_code == 204

    assert client.get(f"/api/perfumes/{first}").status_code == 404
    assert session.scalars(select(Note.name)).all() == ["Fig"]
    assert set(session.scalars(select(House.name))) == {"Creed", "Tiny House"}


@pytest.mark.parametrize("act", [change, remove])
def test_only_the_owner_can_change_or_delete(
    client: TestClient, session: Session, act: Callable[[TestClient, int], Any]
) -> None:
    dataset = Perfume(name="Aventus", house=House(name="Creed"), family="x", wheel_family="Woods")
    session.add(dataset)
    sign_in(client, session, "a@example.com")
    owned = add(client).json()["id"]

    assert act(client, dataset.id).status_code == 404
    sign_in(client, session, "b@example.com")
    assert act(client, owned).status_code == 404
    client.cookies.clear()
    assert act(client, owned).status_code == 401
    assert set(session.scalars(select(Perfume.name))) == {"Aventus", "Corner Shop Oud"}
