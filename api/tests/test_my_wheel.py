from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.wheel import FAMILIES
from tests.test_lists import put
from tests.test_my_perfumes import add, sign_in


def wheel(client: TestClient) -> Any:
    return client.get("/api/my/wheel").json()


def test_listed_perfumes_are_placed(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    perfume_id = add(client, wheel_family="Woods", wheel_secondary_family="Dry Woods").json()["id"]
    add(client, name="On no list")
    put(client, "tried", perfume_id)
    put(client, "owned", perfume_id)

    body = wheel(client)

    assert body["families"] == list(FAMILIES)
    [item] = body["items"]
    assert item["perfume"]["id"] == perfume_id
    assert item["lists"] == ["owned", "tried"]
    assert item["wheel_secondary_family"] == "Dry Woods"
    assert item["angle"] == 184.29  # middle of Woods (167.14), then two thirds of a segment on


def test_the_wheel_is_private(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    put(client, "owned", add(client).json()["id"])

    sign_in(client, session, "b@example.com")

    assert wheel(client)["items"] == []


def test_signed_out_is_refused(client: TestClient) -> None:
    assert client.get("/api/my/wheel").status_code == 401
