"""Perfumes a user adds because the dataset lacks them. Private to whoever added them."""

from fastapi import APIRouter
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models import LAYERS, House, Note, Perfume, PerfumeNote, User
from app.perfumes import full
from app.schemas import OwnPerfumeIn, PerfumeDetail, PyramidIn
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/perfumes", tags=["own perfumes"])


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


@router.post("", status_code=201, responses={401: {}})
def add_perfume(body: OwnPerfumeIn, user: CurrentUser, session: SessionDep) -> PerfumeDetail:
    perfume = Perfume(
        owner_id=user.id,  # from the session, never from the request
        house=find_house(session, user, " ".join(body.house.split())),
        name=" ".join(body.name.split()),
        year=body.year,
        concentration=body.concentration,
        family=body.wheel_family,  # there is no dataset wording for these
        wheel_family=body.wheel_family,
        wheel_secondary_family=(
            None
            if body.wheel_secondary_family == body.wheel_family
            else body.wheel_secondary_family
        ),
        notes=pyramid_links(session, body.pyramid),
    )
    session.add(perfume)
    session.commit()
    return full(perfume)
