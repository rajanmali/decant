from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import config
from tests.test_lists import dataset_perfume, put
from tests.test_my_perfumes import add, sign_in

EMPTY: dict[str, Any] = {"lists": [], "format": None, "rating": None, "note": None}


def url(perfume_id: int) -> str:
    return f"/api/my/perfumes/{perfume_id}/details"


def change(client: TestClient, perfume_id: int, body: dict[str, Any]) -> Any:
    return client.patch(url(perfume_id), json=body, headers={"origin": config.app_url()})


def test_changes_only_what_is_sent(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    assert client.get(url(perfume_id)).json() == EMPTY

    change(client, perfume_id, {"format": "decant", "rating": 4})
    changed = change(client, perfume_id, {"note": "  Warm.\nLasts all day.  "}).json()

    assert changed == EMPTY | {"format": "decant", "rating": 4, "note": "Warm.\nLasts all day."}
    assert client.get(url(perfume_id)).json() == changed
    cleared = change(client, perfume_id, {"rating": None, "note": "   "}).json()
    assert cleared == EMPTY | {"format": "decant"}
    assert change(client, perfume_id, {}).json() == cleared


def test_shows_in_the_collection(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    change(client, perfume_id, {"format": "bottle", "rating": 5})
    assert client.get("/api/my/lists").json()["items"] == []  # details alone are not a list

    put(client, "owned", perfume_id)

    item = client.get("/api/my/lists").json()["items"][0]
    assert (item["lists"], item["format"], item["rating"]) == (["owned"], "bottle", 5)
    assert client.get(url(perfume_id)).json()["lists"] == ["owned"]


def test_each_user_has_their_own(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    change(client, perfume_id, {"note": "mine", "rating": 2})
    put(client, "owned", perfume_id)

    sign_in(client, session, "b@example.com")

    assert client.get(url(perfume_id)).json() == EMPTY
    change(client, perfume_id, {"rating": 5})
    put(client, "liked", perfume_id)
    item = client.get("/api/my/lists").json()["items"][0]
    assert (item["lists"], item["rating"]) == (["liked"], 5)


def test_someone_elses_perfume_is_not_found(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]
    assert change(client, perfume_id, {"rating": 3}).status_code == 200

    sign_in(client, session, "b@example.com")

    assert client.get(url(perfume_id)).status_code == 404
    assert change(client, perfume_id, {"rating": 1}).status_code == 404


@pytest.mark.parametrize(
    "body",
    [
        {"rating": 0},
        {"rating": 6},
        {"format": "tester"},
        {"note": "x" * 1001},
        {"note": "null\x00byte"},
        {"user_id": 1},
    ],
)
def test_bad_input_is_refused(client: TestClient, session: Session, body: dict[str, Any]) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")

    assert change(client, perfume_id, body).status_code == 422


@pytest.mark.parametrize("method", ["GET", "PATCH"])
def test_signed_out_is_refused(client: TestClient, method: str) -> None:
    response = client.request(method, url(1), json={}, headers={"origin": config.app_url()})

    assert response.status_code == 401
