"""Perfumes a user adds because the dataset lacks them. Private to whoever added them."""

from typing import Annotated

from fastapi import APIRouter, HTTPException, Path
from sqlalchemy import delete, exists, func, or_, select
from sqlalchemy.orm import Session

from app.models import LAYERS, House, Note, Perfume, PerfumeNote, User
from app.perfumes import full
from app.schemas import OwnPerfumeIn, PerfumeDetail, PyramidIn
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/perfumes", tags=["own perfumes"])

PerfumeId = Annotated[int, Path(ge=1, le=2_147_483_647)]


def find_house(session: Session, user: User, name: str) -> House:
    """A dataset house or one of this user's, ignoring case and accents; else a new one."""
    house = session.scalar(
        select(House)
        .where(
            func.lower(func.unaccent(House.name)) == func.lower(func.unaccent(name)),
            or_(House.owner_id.is_(None), House.owner_id == user.id),
        )
        .order_by(House.owner_id.asc().nulls_first())
        .limit(1)
    )
    return house or House(name=name, owner_id=user.id)


def find_note(session: Session, name: str) -> Note:
    """Notes are shared by everyone, so one user's typing must not show up for another.

    A new note is always stored in the same capitalisation, whatever was typed. So what
    anyone gets back is the same whether or not somebody else typed that note first.
    """
    note = session.scalar(
        select(Note).where(func.lower(Note.name) == func.lower(name)).order_by(Note.id).limit(1)
    )
    if note is None:
        note = Note(name=name.capitalize())
        session.add(note)  # now, so that the next lookup finds it
    return note


def pyramid_links(session: Session, pyramid: PyramidIn) -> list[PerfumeNote]:
    links: dict[tuple[str, str], PerfumeNote] = {}
    for layer in LAYERS:
        for typed in getattr(pyramid, layer):
            note = find_note(session, " ".join(typed.split()))
            links[layer, note.name] = PerfumeNote(note=note, layer=layer)  # drops repeats
    return list(links.values())


def own_perfume(session: Session, user: User, perfume_id: int) -> Perfume:
    """One of this user's perfumes. A dataset perfume or someone else's is "not found"."""
    perfume = session.scalar(
        select(Perfume).where(Perfume.id == perfume_id, Perfume.owner_id == user.id)
    )
    if perfume is None:
        raise HTTPException(status_code=404, detail="Perfume not found")
    return perfume


def fill(session: Session, user: User, perfume: Perfume, body: OwnPerfumeIn) -> None:
    """Copy what the user typed onto a perfume, new or existing."""
    # Look everything up before touching the perfume, so no query saves it half filled in.
    house = find_house(session, user, " ".join(body.house.split()))
    notes = pyramid_links(session, body.pyramid)
    perfume.house = house
    perfume.name = " ".join(body.name.split())
    perfume.year = body.year
    perfume.concentration = body.concentration
    perfume.family = body.wheel_family  # there is no dataset wording for these
    perfume.wheel_family = body.wheel_family
    secondary = body.wheel_secondary_family
    perfume.wheel_secondary_family = None if secondary == body.wheel_family else secondary
    perfume.notes = notes


def remove_unused(session: Session, user: User, house_id: int, note_ids: set[int]) -> None:
    """Forget a house or note that nothing uses any more, so typed text does not linger."""
    session.flush()  # so the checks below see the change just made
    session.execute(
        delete(House).where(
            House.id == house_id,
            House.owner_id == user.id,  # dataset houses stay
            ~exists().where(Perfume.house_id == House.id),
        )
    )
    session.execute(
        delete(Note).where(Note.id.in_(note_ids), ~exists().where(PerfumeNote.note_id == Note.id))
    )


@router.post("", status_code=201, responses={401: {}})
def add_perfume(body: OwnPerfumeIn, user: CurrentUser, session: SessionDep) -> PerfumeDetail:
    perfume = Perfume(owner_id=user.id)  # from the session, never from the request
    fill(session, user, perfume, body)
    session.add(perfume)
    session.commit()
    return full(perfume)


@router.put("/{perfume_id}", responses={401: {}, 404: {}})
def change_perfume(
    perfume_id: PerfumeId, body: OwnPerfumeIn, user: CurrentUser, session: SessionDep
) -> PerfumeDetail:
    """Replace every field: the edit form always sends the whole perfume."""
    perfume = own_perfume(session, user, perfume_id)
    old_house, old_notes = perfume.house_id, {link.note_id for link in perfume.notes}

    perfume.notes.clear()
    session.flush()  # delete the old links before adding the new ones
    fill(session, user, perfume, body)
    if perfume.house.owner_id == user.id:
        perfume.house.name = " ".join(body.house.split())  # lets them fix their own spelling
    remove_unused(session, user, old_house, old_notes)
    session.commit()
    return full(perfume)


@router.delete("/{perfume_id}", status_code=204, responses={401: {}, 404: {}})
def remove_perfume(perfume_id: PerfumeId, user: CurrentUser, session: SessionDep) -> None:
    perfume = own_perfume(session, user, perfume_id)
    house_id, note_ids = perfume.house_id, {link.note_id for link in perfume.notes}
    session.delete(perfume)
    remove_unused(session, user, house_id, note_ids)
    session.commit()
