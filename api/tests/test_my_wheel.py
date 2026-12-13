from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.wheel import FAMILIES
from tests.test_details import change
from tests.test_lists import dataset_perfume, put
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


def test_an_override_moves_it_for_you_only(client: TestClient, session: Session) -> None:
    perfume_id = dataset_perfume(session)  # a dataset perfume, which everyone can list
    sign_in(client, session, "a@example.com")
    put(client, "owned", perfume_id)
    [before] = wheel(client)["items"]

    saved = change(client, perfume_id, {"angle_override": 300}).json()

    assert saved["angle_override"] == 300
    [moved] = wheel(client)["items"]
    assert (moved["family"], moved["wheel_secondary_family"]) == ("Water", None)
    assert moved["angle"] == 300  # off centre in Water, exactly where it was put

    change(client, perfume_id, {"angle_override": None})
    assert wheel(client)["items"] == [before]

    change(client, perfume_id, {"angle_override": 300})
    sign_in(client, session, "b@example.com")
    put(client, "owned", perfume_id)
    assert wheel(client)["items"] == [before]


def test_the_wheel_is_private(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    put(client, "owned", add(client).json()["id"])

    sign_in(client, session, "b@example.com")

    assert wheel(client)["items"] == []


def test_signed_out_is_refused(client: TestClient) -> None:
    assert client.get("/api/my/wheel").status_code == 401
