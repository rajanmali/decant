from datetime import UTC, date, datetime, timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app import config
from tests.test_lists import dataset_perfume
from tests.test_my_perfumes import add, sign_in

URL = "/api/my/wears"


def log(client: TestClient, perfume_id: int, worn_on: str = "2026-03-02", **extra: Any) -> Any:
    body = {"perfume_id": perfume_id, "worn_on": worn_on} | extra
    return client.post(URL, json=body, headers={"origin": config.app_url()})


def remove(client: TestClient, wear_id: int) -> Any:
    return client.delete(f"{URL}/{wear_id}", headers={"origin": config.app_url()})


def test_history_is_newest_day_first(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")

    first = log(client, perfume_id, "2026-03-02", occasion="work", note=" Lasted. ")
    assert first.status_code == 201
    assert (first.json()["occasion"], first.json()["note"]) == ("work", "Lasted.")
    log(client, perfume_id, "2026-01-15")  # backdated, logged later
    log(client, perfume_id, "2026-03-09")

    body = client.get(URL).json()
    assert [item["worn_on"] for item in body["items"]] == ["2026-03-09", "2026-03-02", "2026-01-15"]
    assert body["total"] == 3
    assert body["items"][0]["perfume"]["id"] == perfume_id
    second_page = client.get(URL, params={"page": 2, "page_size": 2}).json()
    assert [item["worn_on"] for item in second_page["items"]] == ["2026-01-15"]


def test_same_day_is_one_entry(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    first = log(client, perfume_id).json()

    assert log(client, perfume_id).json() == first
    described = log(client, perfume_id, occasion="evenings", note="Dinner").json()
    assert described == first | {"occasion": "evenings", "note": "Dinner"}
    assert log(client, perfume_id).json() == described  # a bare tap clears nothing
    assert client.get(URL).json()["total"] == 1


def test_each_user_has_their_own(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    wear_id = log(client, perfume_id, note="mine").json()["id"]
    first_user = dict(client.cookies)

    sign_in(client, session, "b@example.com")

    assert client.get(URL).json()["items"] == []
    assert remove(client, wear_id).status_code == 404
    assert log(client, perfume_id).json()["note"] is None

    client.cookies.clear()
    client.cookies.update(first_user)
    assert [item["note"] for item in client.get(URL).json()["items"]] == ["mine"]
    assert remove(client, wear_id).status_code == 204
    assert client.get(URL).json()["items"] == []
    assert remove(client, wear_id).status_code == 404


def test_someone_elses_perfume_is_not_found(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]
    assert log(client, perfume_id).status_code == 201

    sign_in(client, session, "b@example.com")

    assert log(client, perfume_id).status_code == 404


@pytest.mark.parametrize(
    "extra",
    [
        {"worn_on": "1899-12-31"},
        {"worn_on": "yesterday"},
        {"worn_on": None},
        {"occasion": "gym"},
        {"note": "x" * 1001},
        {"note": "null\x00byte"},
        {"user_id": 1},
    ],
)
def test_bad_input_is_refused(client: TestClient, session: Session, extra: dict[str, Any]) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    body = {"perfume_id": perfume_id, "worn_on": "2026-03-02"} | extra

    response = client.post(URL, json=body, headers={"origin": config.app_url()})

    assert response.status_code == 422


def test_a_day_ahead_is_allowed_but_no_more(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    today: date = datetime.now(UTC).date()

    assert log(client, perfume_id, str(today + timedelta(days=1))).status_code == 201
    assert log(client, perfume_id, str(today + timedelta(days=2))).status_code == 422


@pytest.mark.parametrize("method,path", [("GET", URL), ("POST", URL), ("DELETE", f"{URL}/1")])
def test_signed_out_is_refused(client: TestClient, method: str, path: str) -> None:
    body = {"perfume_id": 1, "worn_on": "2026-03-02"}

    response = client.request(method, path, json=body, headers={"origin": config.app_url()})

    assert response.status_code == 401
