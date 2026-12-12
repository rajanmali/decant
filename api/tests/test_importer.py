from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.importer import DATA_DIR, import_rows, pyramid, read_perfumes
from app.models import House, Perfume, PerfumeNote
from app.wheel import FAMILIES, wheel_family, wheel_secondary_family


def row(**changes: Any) -> dict[str, Any]:
    base: dict[str, Any] = {
        "id": "test-scent",
        "name": "Test Scent",
        "house": "Test House",
        "year": None,
        "concentration": "eau-de-parfum",
        "family": "Green Leaf",
        "secondary_family": "Wood & Root",
        "seasons": ["spring"],
        "times_of_day": ["day"],
        "description": "",
        "top_notes": ["Lavender"],
        "heart_notes": [],
        "base_notes": ["Cedar"],
        "notes": ["Lavender", "Cedar", "Musk"],
    }
    return base | changes


def count(session: Session, model: type) -> int:
    return session.scalar(select(func.count()).select_from(model)) or 0


def test_imports_a_row(session: Session) -> None:
    import_rows(session, [row()], {"test house": "France"}, {"cedar": "Woody"})
    session.commit()

    perfume = session.scalars(select(Perfume)).one()
    assert (perfume.wheel_family, perfume.wheel_secondary_family) == ("Aromatic", "Woods")
    assert perfume.house.country == "France"
    assert {(n.layer, n.note.name) for n in perfume.notes} == {
        ("top", "Lavender"),
        ("base", "Cedar"),
        ("unspecified", "Musk"),
    }


def test_running_again_updates_instead_of_duplicating(session: Session) -> None:
    import_rows(session, [row()], {}, {})
    session.commit()
    import_rows(session, [row(name="Renamed", base_notes=["Vetiver"], notes=["Vetiver"])], {}, {})
    session.commit()

    perfume = session.scalars(select(Perfume)).one()
    assert perfume.name == "Renamed"
    assert {n.note.name for n in perfume.notes} == {"Lavender", "Vetiver"}
    assert count(session, House) == 1
    assert count(session, PerfumeNote) == 2


def test_every_row_in_the_real_dataset_can_be_mapped() -> None:
    rows = read_perfumes(DATA_DIR / "perfumes.jsonl")

    assert len({r["id"] for r in rows}) == len(rows) == 1479
    for r in rows:
        primary = wheel_family(r["family"], r["notes"])
        assert primary in FAMILIES
        wheel_secondary_family(r["secondary_family"], primary)
        assert pyramid(r)
