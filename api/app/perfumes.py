"""Public catalogue routes: search, and one perfume with its notes."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Path, Query, Request
from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app import ratelimit
from app.db import get_session
from app.models import House, Perfume, PerfumeNote, User
from app.schemas import (
    NoteOut,
    PerfumeDetail,
    PerfumeSummary,
    Pyramid,
    SearchParams,
    SearchResults,
)
from app.sessions import OptionalUser

router = APIRouter(prefix="/api/perfumes", tags=["perfumes"])

SessionDep = Annotated[Session, Depends(get_session)]

# How alike a word must be to count as a match: 0 is anything, 1 is identical.
SIMILARITY_THRESHOLD = 0.4


def visible_to(user: User | None) -> ColumnElement[bool]:
    """The one rule about who sees which perfume. Every query for perfumes must use it."""
    dataset = Perfume.owner_id.is_(None)
    return dataset if user is None else or_(dataset, Perfume.owner_id == user.id)


def require_visible(session: Session, user: User, perfume_id: int) -> None:
    """Stop here unless this user may see the perfume."""
    query = select(Perfume.id).where(Perfume.id == perfume_id, visible_to(user))
    if session.scalar(query) is None:
        raise HTTPException(status_code=404, detail="Perfume not found")


def summary(perfume: Perfume) -> PerfumeSummary:
    return PerfumeSummary(
        id=perfume.id,
        name=perfume.name,
        house=perfume.house.name,
        year=perfume.year,
        concentration=perfume.concentration,
        wheel_family=perfume.wheel_family,
        mine=perfume.owner_id is not None,  # other people's are never loaded
    )


def limit_searches(request: Request) -> None:
    ratelimit.searches.check(ratelimit.client_ip(request))


@router.get("", dependencies=[Depends(limit_searches)], responses={429: {}})
def search(
    params: Annotated[SearchParams, Query()], session: SessionDep, user: OptionalUser
) -> SearchResults:
    """Best matches first. With no search text, everything by house and name."""
    query = select(Perfume).join(Perfume.house).where(visible_to(user))
    order: list[ColumnElement[Any]] = [House.name.asc(), Perfume.name.asc(), Perfume.id.asc()]

    if params.q:
        text = func.lower(func.unaccent(House.name + " " + Perfume.name))
        wanted = func.lower(func.unaccent(params.q))
        contains = func.strpos(text, wanted) > 0
        score = func.word_similarity(wanted, text)
        query = query.where(or_(contains, score >= SIMILARITY_THRESHOLD))
        # Among equal matches, prefer the name that is closest as a whole: searching
        # "libre" should show Libre before everything by Etat Libre d'Orange.
        closeness = func.similarity(wanted, func.lower(func.unaccent(Perfume.name)))
        order = [contains.desc(), score.desc(), closeness.desc(), *order]

    total = session.scalar(select(func.count()).select_from(query.subquery())) or 0
    page = (
        query.options(joinedload(Perfume.house))
        .order_by(*order)
        .offset((params.page - 1) * params.page_size)
        .limit(params.page_size)
    )
    return SearchResults(
        items=[summary(perfume) for perfume in session.scalars(page)],
        total=total,
        page=params.page,
        page_size=params.page_size,
    )


@router.get("/{perfume_id}", responses={404: {"description": "No such perfume"}})
def detail(
    perfume_id: Annotated[int, Path(ge=1, le=2_147_483_647)],
    session: SessionDep,
    user: OptionalUser,
) -> PerfumeDetail:
    perfume = session.scalar(
        select(Perfume)
        .where(Perfume.id == perfume_id, visible_to(user))
        .options(
            joinedload(Perfume.house),
            selectinload(Perfume.notes).joinedload(PerfumeNote.note),
        )
    )
    # Someone else's perfume gets the same answer as a missing one.
    if perfume is None:
        raise HTTPException(status_code=404, detail="Perfume not found")
    return full(perfume)


def full(perfume: Perfume) -> PerfumeDetail:
    """Everything about one perfume. The caller has already checked who may see it."""
    pyramid = Pyramid()
    for link in sorted(perfume.notes, key=lambda link: link.note.name):
        note = NoteOut(name=link.note.name, material_family=link.note.material_family)
        getattr(pyramid, link.layer).append(note)

    return PerfumeDetail(
        **summary(perfume).model_dump(),
        house_country=perfume.house.country,
        wheel_secondary_family=perfume.wheel_secondary_family,
        seasons=perfume.seasons,
        times_of_day=perfume.times_of_day,
        description=perfume.description,
        pyramid=pyramid,
    )
