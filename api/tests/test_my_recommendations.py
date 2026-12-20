from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.importer import import_rows
from app.models import Perfume
from tests.test_importer import row
from tests.test_lists import put
from tests.test_my_perfumes import add, sign_in


def perfume(name: str, top: list[str], base: list[str] | None = None) -> dict[str, Any]:
    base = base or []
    return row(id=name, name=name, top_notes=top, base_notes=base, heart_notes=[], notes=top + base)


def load(session: Session, *rows: dict[str, Any]) -> dict[str, int]:
    import_rows(session, list(rows), {}, {})
    session.commit()
    return {p.name: p.id for p in session.scalars(select(Perfume))}


def picks(client: TestClient) -> Any:
    return client.get("/api/my/recommendations").json()


def test_picks_share_notes_and_say_which(client: TestClient, session: Session) -> None:
    ids = load(
        session,
        perfume("Mine", ["Lavender"], ["Cedar", "Musk"]),
        perfume("Match", ["Lavender"], ["Cedar"]),
        perfume("Only one", ["Lavender"], ["Oud"]),
        perfume("Nothing", ["Rose"]),
    )
    sign_in(client, session, "a@example.com")
    put(client, "owned", ids["Mine"])

    body = picks(client)

    assert body["based_on"] == 1
    [item] = body["items"]
    assert item["perfume"]["name"] == "Match"
    assert sorted(item["shared_notes"]) == ["Cedar", "Lavender"]


def test_a_rarer_shared_note_counts_for_more(client: TestClient, session: Session) -> None:
    ids = load(
        session,
        perfume("Mine", ["Lavender", "Musk"], ["Cedar"]),
        perfume("Common", ["Lavender"], ["Musk"]),
        perfume("Rare", ["Lavender"], ["Cedar"]),
        perfume("Filler one", ["Musk"]),
        perfume("Filler two", ["Musk"]),
    )
    sign_in(client, session, "a@example.com")
    put(client, "liked", ids["Mine"])

    names = [item["perfume"]["name"] for item in picks(client)["items"]]

    assert names == ["Rare", "Common"]


def test_perfumes_already_on_a_list_are_left_out(client: TestClient, session: Session) -> None:
    ids = load(
        session,
        perfume("Mine", ["Lavender"], ["Cedar"]),
        perfume("Wanted", ["Lavender"], ["Cedar"]),
    )
    sign_in(client, session, "a@example.com")
    put(client, "owned", ids["Mine"])
    put(client, "wishlist", ids["Wanted"])

    assert picks(client)["items"] == []


def test_a_wishlist_alone_gives_no_picks(client: TestClient, session: Session) -> None:
    ids = load(session, perfume("Wanted", ["Lavender"], ["Cedar"]), perfume("Match", ["Lavender"]))
    sign_in(client, session, "a@example.com")
    put(client, "wishlist", ids["Wanted"])

    assert picks(client) == {"based_on": 0, "items": []}


def test_nobody_else_s_own_perfume_is_picked(client: TestClient, session: Session) -> None:
    ids = load(session, perfume("Mine", ["Lavender"], ["Cedar"]))
    sign_in(client, session, "b@example.com")
    add(client, name="Private match", pyramid={"top": ["Lavender"], "base": ["Cedar"]})
    sign_in(client, session, "a@example.com")
    put(client, "owned", ids["Mine"])

    assert picks(client)["items"] == []


def test_signing_in_is_required(client: TestClient) -> None:
    assert client.get("/api/my/recommendations").status_code == 401
