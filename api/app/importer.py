"""Load the Scento dataset into the database. Safe to run again: it updates, never duplicates.

Run with: uv run python -m app.importer
"""

import csv
import json
from pathlib import Path
from typing import Any

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, selectinload

from app.db import database_url
from app.models import House, Note, Perfume, PerfumeNote
from app.wheel import wheel_family, wheel_secondary_family

DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "scento"


def read_perfumes(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as file:
        return [json.loads(line) for line in file if line.strip()]


def read_column(path: Path, column: str) -> dict[str, str]:
    """Map each row's lower-cased name to one column, skipping blanks."""
    with path.open(encoding="utf-8", newline="") as file:
        return {row["name"].lower(): row[column] for row in csv.DictReader(file) if row[column]}


def pyramid(row: dict[str, Any]) -> list[tuple[str, str]]:
    """(layer, note) pairs. Notes the dataset doesn't place in a layer are 'unspecified'."""
    layered = [(layer, n) for layer in ("top", "heart", "base") for n in row[f"{layer}_notes"]]
    placed = {note for _, note in layered}
    loose = [("unspecified", n) for n in row["notes"] if n not in placed]
    return list(dict.fromkeys(layered + loose))  # drop repeats, keep order


def import_rows(
    session: Session,
    rows: list[dict[str, Any]],
    countries: dict[str, str],
    material_families: dict[str, str],
) -> None:
    """Insert or update every row. The caller commits."""
    # Load what exists once, instead of querying inside the loop.
    # Only the dataset's own rows: what users added is never touched.
    dataset_houses = select(House).where(House.owner_id.is_(None))
    houses = {house.name: house for house in session.scalars(dataset_houses)}
    notes = {note.name: note for note in session.scalars(select(Note))}
    with_notes = (
        select(Perfume).where(Perfume.owner_id.is_(None)).options(selectinload(Perfume.notes))
    )
    perfumes = {p.external_id: p for p in session.scalars(with_notes)}

    for row in rows:
        house = houses.get(row["house"])
        if house is None:
            house = houses[row["house"]] = House(name=row["house"])
        house.country = countries.get(row["house"].lower())

        perfume = perfumes.get(row["id"])
        if perfume is None:
            perfume = perfumes[row["id"]] = Perfume(external_id=row["id"])
            session.add(perfume)

        primary = wheel_family(row["family"], row["notes"])
        perfume.house = house
        perfume.name = row["name"]
        perfume.year = row["year"] or None
        perfume.concentration = row["concentration"] or None
        perfume.family = row["family"]
        perfume.secondary_family = row["secondary_family"] or None
        perfume.wheel_family = primary
        perfume.wheel_secondary_family = wheel_secondary_family(row["secondary_family"], primary)
        perfume.seasons = row["seasons"]
        perfume.times_of_day = row["times_of_day"]
        perfume.description = row["description"] or None

        wanted = pyramid(row)
        if {(n.layer, n.note.name) for n in perfume.notes} != set(wanted):
            perfume.notes.clear()
            session.flush()  # delete the old links before adding the new ones
            for layer, name in wanted:
                if name not in notes:
                    family = material_families.get(name.lower())
                    notes[name] = Note(name=name, material_family=family)
                perfume.notes.append(PerfumeNote(note=notes[name], layer=layer))


def main() -> None:
    rows = read_perfumes(DATA_DIR / "perfumes.jsonl")
    countries = read_column(DATA_DIR / "houses.csv", "country")
    materials = read_column(DATA_DIR / "materials.csv", "material_family")

    with Session(create_engine(database_url())) as session, session.begin():
        import_rows(session, rows, countries, materials)
    print(f"Imported {len(rows)} perfumes.")


if __name__ == "__main__":
    main()
