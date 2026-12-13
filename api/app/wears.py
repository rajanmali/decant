"""The wear log: what a user wore, and on which day."""

from typing import Annotated, cast

from fastapi import APIRouter, HTTPException, Path, Query
from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import joinedload

from app.models import Perfume, WearLog
from app.perfumes import require_visible, summary, visible_to
from app.schemas import Occasion, PageParams, Wear, WearIn, Wears
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/wears", tags=["wear log"])

WITH_PERFUME = joinedload(WearLog.perfume).joinedload(Perfume.house)


def wear(entry: WearLog) -> Wear:
    return Wear(
        id=entry.id,
        perfume=summary(entry.perfume),
        worn_on=entry.worn_on,
        occasion=cast(Occasion | None, entry.occasion),  # the database allows no other
        note=entry.note,
    )


@router.get("", responses={401: {}})
def history(
    params: Annotated[PageParams, Query()], user: CurrentUser, session: SessionDep
) -> Wears:
    """This user's wears, newest day first."""
    query = (
        select(WearLog).join(WearLog.perfume).where(WearLog.user_id == user.id, visible_to(user))
    )
    total = session.scalar(select(func.count()).select_from(query.subquery())) or 0
    page = (
        query.options(WITH_PERFUME)
        .order_by(WearLog.worn_on.desc(), WearLog.id.desc())
        .offset((params.page - 1) * params.page_size)
        .limit(params.page_size)
    )
    return Wears(
        items=[wear(entry) for entry in session.scalars(page)],
        total=total,
        page=params.page,
        page_size=params.page_size,
    )


@router.post("", status_code=201, responses={401: {}, 404: {}})
def log_wear(body: WearIn, user: CurrentUser, session: SessionDep) -> Wear:
    """Log a perfume for a day.

    Logging it again for the same day adds no second entry. It fills in the occasion or
    note if one is sent, so "wore today" can be tapped first and described afterwards.
    """
    require_visible(session, user, body.perfume_id)
    sent: dict[str, str] = {}
    if body.occasion:
        sent["occasion"] = body.occasion
    if body.note:
        sent["note"] = body.note
    statement = insert(WearLog).values(
        user_id=user.id, perfume_id=body.perfume_id, worn_on=body.worn_on, **sent
    )
    # Updating worn_on to itself changes nothing, but makes the statement return the id.
    entry_id = session.scalar(
        statement.on_conflict_do_update(
            index_elements=[WearLog.user_id, WearLog.perfume_id, WearLog.worn_on],
            set_=sent or {"worn_on": body.worn_on},
        ).returning(WearLog.id)
    )
    session.commit()
    entry = session.scalars(
        select(WearLog).where(WearLog.id == entry_id).options(WITH_PERFUME)
    ).one()
    return wear(entry)


@router.delete("/{wear_id}", status_code=204, responses={401: {}, 404: {}})
def remove_wear(
    wear_id: Annotated[int, Path(ge=1, le=2_147_483_647)],
    user: CurrentUser,
    session: SessionDep,
) -> None:
    """Someone else's entry gets the same answer as a missing one."""
    removed = session.scalar(
        delete(WearLog)
        .where(WearLog.id == wear_id, WearLog.user_id == user.id)
        .returning(WearLog.id)
    )
    if removed is None:
        raise HTTPException(status_code=404, detail="Entry not found")
    session.commit()
