from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import config
from app.importer import import_rows
from app.models import ListEntry, Perfume
from tests.test_importer import row
from tests.test_my_perfumes import add, sign_in


def dataset_perfume(session: Session) -> int:
    import_rows(session, [row()], {}, {})
    session.commit()
    return session.scalars(select(Perfume)).one().id


def put(client: TestClient, list_name: str, perfume_id: int) -> Any:
    url = f"/api/my/lists/{list_name}/{perfume_id}"
    response = client.put(url, headers={"origin": config.app_url()})
    return response.status_code


def take_off(client: TestClient, list_name: str, perfume_id: int) -> Any:
    url = f"/api/my/lists/{list_name}/{perfume_id}"
    response = client.delete(url, headers={"origin": config.app_url()})
    return response.status_code


def lists_of(client: TestClient) -> list[list[str]]:
    return [item["lists"] for item in client.get("/api/my/lists").json()["items"]]


def entry_count(session: Session) -> int | None:
    return session.scalar(select(func.count()).select_from(ListEntry))


def test_add_to_several_lists_and_take_off(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")

    assert put(client, "tried", perfume_id) == 204
    assert put(client, "owned", perfume_id) == 204
    assert put(client, "owned", perfume_id) == 204  # again: no error, no second row
    assert lists_of(client) == [["owned", "tried"]]
    assert entry_count(session) == 2

    assert take_off(client, "tried", perfume_id) == 204
    assert take_off(client, "tried", perfume_id) == 204
    assert lists_of(client) == [["owned"]]


def test_lists_are_private(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)
    sign_in(client, session, "a@example.com")
    put(client, "owned", perfume_id)

    sign_in(client, session, "b@example.com")

    assert lists_of(client) == []
    assert take_off(client, "owned", perfume_id) == 204
    assert entry_count(session) == 1  # A's entry is untouched


def test_cannot_list_someone_elses_perfume(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]
    assert put(client, "owned", perfume_id) == 204  # your own is fine

    sign_in(client, session, "b@example.com")

    assert put(client, "liked", perfume_id) == 404
    assert put(client, "liked", perfume_id + 1) == 404  # same answer as a missing one
    assert entry_count(session) == 1


def test_deleting_a_perfume_takes_it_off_your_lists(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client).json()["id"]
    put(client, "owned", perfume_id)

    client.delete(f"/api/my/perfumes/{perfume_id}", headers={"origin": config.app_url()})

    assert lists_of(client) == []


@pytest.mark.parametrize("method", ["GET", "PUT", "DELETE"])
def test_signed_out_is_refused(client: TestClient, method: str) -> None:
    url = "/api/my/lists" if method == "GET" else "/api/my/lists/owned/1"

    response = client.request(method, url, headers={"origin": config.app_url()})

    assert response.status_code == 401


def test_unknown_list_is_refused(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")

    assert put(client, "hated", dataset_perfume(session)) == 422
