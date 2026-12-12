import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import House, Note, Perfume, PerfumeNote


def make_perfume() -> Perfume:
    perfume = Perfume(
        name="Test Scent",
        family="Wood & Root",
        wheel_family="Woods",
        house=House(name="Test House"),
    )
    perfume.notes = [
        PerfumeNote(note=Note(name="Bergamot"), layer="top"),
        PerfumeNote(note=Note(name="Cedar"), layer="base"),
    ]
    return perfume


def test_migrations_match_the_models(engine: Engine, alembic_config: Config) -> None:
    # Fails if a model changed without a new migration.
    command.check(alembic_config)


def test_migrations_can_be_undone_and_reapplied(engine: Engine, alembic_config: Config) -> None:
    command.downgrade(alembic_config, "base")
    command.upgrade(alembic_config, "head")


def test_saves_a_perfume_with_its_pyramid(session: Session) -> None:
    session.add(make_perfume())
    session.commit()

    saved = session.scalars(select(Perfume)).one()

    assert saved.house.name == "Test House"
    assert saved.seasons == []
    assert {(n.layer, n.note.name) for n in saved.notes} == {("top", "Bergamot"), ("base", "Cedar")}


def test_rejects_an_unknown_layer(session: Session) -> None:
    perfume = make_perfume()
    perfume.notes[0].layer = "middle"
    session.add(perfume)

    with pytest.raises(IntegrityError):
        session.commit()


def test_rejects_two_houses_with_one_name(session: Session) -> None:
    session.add_all([House(name="Same"), House(name="Same")])

    with pytest.raises(IntegrityError):
        session.commit()


def test_deleting_a_perfume_removes_its_pyramid_but_keeps_notes(session: Session) -> None:
    perfume = make_perfume()
    session.add(perfume)
    session.commit()

    session.delete(perfume)
    session.commit()

    assert session.scalar(select(func.count()).select_from(PerfumeNote)) == 0
    assert session.scalar(select(func.count()).select_from(Note)) == 2
