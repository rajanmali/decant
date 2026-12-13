"""What a user says about a perfume: bottle, decant or sample, a rating, a note,
the occasions it suits and where it sits on their wheel.

This works for any perfume they can see, whether or not it is on one of their lists.
"""

from typing import cast

from fastapi import APIRouter
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import LISTS, OCCASIONS, ListEntry, OccasionTag, User, UserPerfume
from app.my_perfumes import PerfumeId
from app.perfumes import require_visible
from app.schemas import DetailsIn, Format, ListName, MyDetails, Occasion
from app.sessions import CurrentUser, SessionDep
from app.wheel import Family

router = APIRouter(prefix="/api/my/perfumes", tags=["my details"])


def my_details(session: Session, user: User, perfume_id: int) -> MyDetails:
    on = session.scalars(
        select(ListEntry.list).where(
            ListEntry.user_id == user.id, ListEntry.perfume_id == perfume_id
        )
    )
    saved = session.get(UserPerfume, (user.id, perfume_id))
    tags = session.scalars(
        select(OccasionTag.occasion).where(
            OccasionTag.user_id == user.id, OccasionTag.perfume_id == perfume_id
        )
    )
    return MyDetails(
        lists=[cast(ListName, name) for name in sorted(on, key=LISTS.index)],
        format=cast(Format | None, saved.format) if saved else None,
        rating=saved.rating if saved else None,
        note=saved.note if saved else None,
        occasions=[cast(Occasion, name) for name in sorted(tags, key=OCCASIONS.index)],
        family_override=cast(Family | None, saved.family_override) if saved else None,
    )


def replace_occasions(
    session: Session, user: User, perfume_id: int, occasions: list[Occasion]
) -> None:
    session.execute(
        delete(OccasionTag).where(
            OccasionTag.user_id == user.id, OccasionTag.perfume_id == perfume_id
        )
    )
    if occasions:
        # A repeated name, or a second request racing this one, must not be an error.
        session.execute(
            insert(OccasionTag)
            .values(
                [
                    {"user_id": user.id, "perfume_id": perfume_id, "occasion": name}
                    for name in occasions
                ]
            )
            .on_conflict_do_nothing()
        )


@router.get("/{perfume_id}/details", responses={401: {}, 404: {}})
def read_details(perfume_id: PerfumeId, user: CurrentUser, session: SessionDep) -> MyDetails:
    require_visible(session, user, perfume_id)
    return my_details(session, user, perfume_id)


@router.patch("/{perfume_id}/details", responses={401: {}, 404: {}})
def change_details(
    perfume_id: PerfumeId, body: DetailsIn, user: CurrentUser, session: SessionDep
) -> MyDetails:
    """Change only the fields that were sent. Sending null clears one."""
    require_visible(session, user, perfume_id)
    changes = body.model_dump(exclude_unset=True)
    if "note" in changes:
        changes["note"] = changes["note"] or None  # an emptied box means no note
    # Occasions live in their own table, so they are saved separately from the other fields.
    if "occasions" in changes:
        replace_occasions(session, user, perfume_id, changes.pop("occasions") or [])
    if changes:
        # One statement that adds the row, or updates it if it is already there.
        session.execute(
            insert(UserPerfume)
            .values(user_id=user.id, perfume_id=perfume_id, **changes)
            .on_conflict_do_update(
                index_elements=[UserPerfume.user_id, UserPerfume.perfume_id], set_=changes
            )
        )
    session.commit()  # both tables together, or neither
    return my_details(session, user, perfume_id)
