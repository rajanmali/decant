from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db import get_session
from app.main import app
from app.models import House, Note, Perfume, PerfumeNote


@pytest.fixture
def client(session: Session) -> Iterator[TestClient]:
    """An API client that reads from the test database."""
    app.dependency_overrides[get_session] = lambda: session
    yield TestClient(app)
    app.dependency_overrides.clear()


def add(session: Session, house: House, name: str) -> Perfume:
    perfume = Perfume(name=name, house=house, family="Wood & Root", wheel_family="Woods")
    session.add(perfume)
    session.commit()
    return perfume


@pytest.fixture
def catalogue(session: Session) -> None:
    hermes = House(name="Hermès", country="France")
    creed = House(name="Creed")
    add(session, hermes, "Terre d'Hermès")
    add(session, creed, "Aventus")
    add(session, creed, "Silver Mountain Water")


def names(client: TestClient, **params: str | int) -> list[str]:
    response = client.get("/api/perfumes", params=params)
    assert response.status_code == 200
    return [item["name"] for item in response.json()["items"]]


@pytest.mark.parametrize(
    ("q", "expected"),
    [
        ("aventus", "Aventus"),
        ("Aventsu", "Aventus"),  # typo
        ("terre hermes", "Terre d'Hermès"),  # missing accent
        ("silver mount", "Silver Mountain Water"),  # part of a name
    ],
)
def test_finds_a_perfume(client: TestClient, catalogue: None, q: str, expected: str) -> None:
    assert names(client, q=q)[0] == expected


def test_ranks_the_named_perfume_above_a_house_match(client: TestClient, session: Session) -> None:
    add(session, House(name="Etat Libre d'Orange"), "Like This")
    add(session, House(name="Yves Saint Laurent"), "Libre")

    assert names(client, q="libre") == ["Libre", "Like This"]


def test_searches_by_house(client: TestClient, catalogue: None) -> None:
    assert names(client, q="creed") == ["Aventus", "Silver Mountain Water"]


@pytest.mark.parametrize("q", ["zzzzzz", "%", "_"])
def test_returns_nothing_for_no_match(client: TestClient, catalogue: None, q: str) -> None:
    assert names(client, q=q) == []


def test_pages_through_everything(client: TestClient, catalogue: None) -> None:
    first = client.get("/api/perfumes", params={"page_size": 2}).json()

    assert first["total"] == 3
    assert [item["name"] for item in first["items"]] == ["Aventus", "Silver Mountain Water"]
    assert names(client, page=2, page_size=2) == ["Terre d'Hermès"]


@pytest.mark.parametrize(
    "params", [{"page": 0}, {"page_size": 51}, {"q": "a" * 101}, {"sort": "name"}]
)
def test_rejects_bad_parameters(client: TestClient, params: dict[str, str | int]) -> None:
    assert client.get("/api/perfumes", params=params).status_code == 422


def test_shows_one_perfume_with_its_pyramid(client: TestClient, session: Session) -> None:
    perfume = add(session, House(name="Test House", country="Italy"), "Test Scent")
    perfume.notes = [
        PerfumeNote(note=Note(name="Cedar", material_family="Woody"), layer="base"),
        PerfumeNote(note=Note(name="Bergamot"), layer="top"),
    ]
    session.commit()

    body = client.get(f"/api/perfumes/{perfume.id}").json()

    assert (body["name"], body["house"], body["house_country"]) == (
        "Test Scent",
        "Test House",
        "Italy",
    )
    assert body["pyramid"]["top"] == [{"name": "Bergamot", "material_family": None}]
    assert body["pyramid"]["base"] == [{"name": "Cedar", "material_family": "Woody"}]
    assert body["pyramid"]["heart"] == []


@pytest.mark.parametrize(("perfume_id", "status"), [("999999", 404), ("0", 422), ("abc", 422)])
def test_handles_unknown_ids(client: TestClient, perfume_id: str, status: int) -> None:
    assert client.get(f"/api/perfumes/{perfume_id}").status_code == status
