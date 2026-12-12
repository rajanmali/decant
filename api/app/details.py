"""What a user says about a perfume: bottle, decant or sample, a rating and a note.

This works for any perfume they can see, whether or not it is on one of their lists.
"""

from typing import cast

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import LISTS, ListEntry, User, UserPerfume
from app.my_perfumes import PerfumeId
from app.perfumes import require_visible
from app.schemas import DetailsIn, Format, ListName, MyDetails
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/perfumes", tags=["my details"])


def my_details(session: Session, user: User, perfume_id: int) -> MyDetails:
    on = session.scalars(
        select(ListEntry.list).where(
            ListEntry.user_id == user.id, ListEntry.perfume_id == perfume_id
        )
    )
    saved = session.get(UserPerfume, (user.id, perfume_id))
    return MyDetails(
        lists=[cast(ListName, name) for name in sorted(on, key=LISTS.index)],
        format=cast(Format | None, saved.format) if saved else None,
        rating=saved.rating if saved else None,
        note=saved.note if saved else None,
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
    if changes:
        # One statement that adds the row, or updates it if it is already there.
        session.execute(
            insert(UserPerfume)
            .values(user_id=user.id, perfume_id=perfume_id, **changes)
            .on_conflict_do_update(
                index_elements=[UserPerfume.user_id, UserPerfume.perfume_id], set_=changes
            )
        )
        session.commit()
    return my_details(session, user, perfume_id)
