from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.importer import import_rows
from tests.test_details import change
from tests.test_importer import row
from tests.test_lists import put
from tests.test_my_perfumes import add, sign_in


def gaps(client: TestClient) -> Any:
    return client.get("/api/my/gaps").json()


def counts(items: list[dict[str, Any]]) -> dict[str, int]:
    return {item["name"]: item["count"] for item in items}


def test_a_new_account_has_a_gap_everywhere(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")

    body = gaps(client)

    assert body["owned"] == 0
    assert counts(body["seasons"]) == {"spring": 0, "summer": 0, "autumn": 0, "winter": 0}
    assert counts(body["occasions"]) == {"work": 0, "weekends": 0, "evenings": 0, "special": 0}


def test_owned_perfumes_fill_seasons_and_occasions(client: TestClient, session: Session) -> None:
    import_rows(session, [row(seasons=["spring", "summer"])], {}, {})
    session.commit()
    sign_in(client, session, "a@example.com")
    perfume_id = client.get("/api/perfumes", params={"q": "Test Scent"}).json()["items"][0]["id"]
    put(client, "owned", perfume_id)
    change(client, perfume_id, {"occasions": ["work", "evenings"]})

    body = gaps(client)

    assert body["owned"] == 1
    assert counts(body["seasons"]) == {"spring": 1, "summer": 1, "autumn": 0, "winter": 0}
    assert counts(body["occasions"]) == {"work": 1, "weekends": 0, "evenings": 1, "special": 0}


def test_only_owned_perfumes_count(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]
    change(client, perfume_id, {"occasions": ["special"]})
    put(client, "wishlist", perfume_id)

    body = gaps(client)

    assert body["owned"] == 0
    assert counts(body["occasions"])["special"] == 0


def test_nobody_else_sees_your_gaps(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]
    put(client, "owned", perfume_id)
    change(client, perfume_id, {"occasions": ["work"]})
    sign_in(client, session, "b@example.com")

    body = gaps(client)

    assert body["owned"] == 0
    assert counts(body["occasions"])["work"] == 0


def test_signing_in_is_required(client: TestClient) -> None:
    assert client.get("/api/my/gaps").status_code == 401
