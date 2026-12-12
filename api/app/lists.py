"""A user's lists: owned, wishlist, liked and tried."""

from typing import cast

from fastapi import APIRouter
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import joinedload

from app.models import LISTS, OCCASIONS, House, ListEntry, OccasionTag, Perfume, UserPerfume
from app.my_perfumes import PerfumeId
from app.perfumes import require_visible, summary, visible_to
from app.schemas import Collection, CollectionItem, Format, ListName, Occasion
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/lists", tags=["lists"])


@router.get("", responses={401: {}})
def collection(user: CurrentUser, session: SessionDep) -> Collection:
    """Every perfume on any of this user's lists, by house and name."""
    entries = session.scalars(
        select(ListEntry)
        .join(ListEntry.perfume)
        .join(Perfume.house)
        .where(ListEntry.user_id == user.id, visible_to(user))
        .options(joinedload(ListEntry.perfume).joinedload(Perfume.house))
        .order_by(House.name, Perfume.name, Perfume.id)
    )
    # One row per perfume and list comes back; group them into one item per perfume.
    items: dict[int, CollectionItem] = {}
    for entry in entries:
        item = items.get(entry.perfume_id)
        if item is None:
            item = CollectionItem(perfume=summary(entry.perfume), lists=[])
            items[entry.perfume_id] = item
        item.lists.append(cast(ListName, entry.list))  # the database allows no other
    about = session.scalars(select(UserPerfume).where(UserPerfume.user_id == user.id))
    for details in about:
        if found := items.get(details.perfume_id):  # rated but on no list: not shown
            found.format = cast(Format | None, details.format)
            found.rating = details.rating
    tags = session.scalars(select(OccasionTag).where(OccasionTag.user_id == user.id))
    for tag in tags:
        if found := items.get(tag.perfume_id):
            found.occasions.append(cast(Occasion, tag.occasion))
    for item in items.values():
        item.lists.sort(key=LISTS.index)
        item.occasions.sort(key=OCCASIONS.index)
    return Collection(items=list(items.values()))


@router.put("/{list_name}/{perfume_id}", status_code=204, responses={401: {}, 404: {}})
def add_to_list(
    list_name: ListName, perfume_id: PerfumeId, user: CurrentUser, session: SessionDep
) -> None:
    """Adding twice is not an error, so a double tap does no harm."""
    require_visible(session, user, perfume_id)
    session.execute(
        insert(ListEntry)
        .values(user_id=user.id, perfume_id=perfume_id, list=list_name)
        .on_conflict_do_nothing()
    )
    session.commit()


@router.delete("/{list_name}/{perfume_id}", status_code=204, responses={401: {}})
def remove_from_list(
    list_name: ListName, perfume_id: PerfumeId, user: CurrentUser, session: SessionDep
) -> None:
    """Removing what is not there succeeds too. Only this user's own row can match."""
    session.execute(
        delete(ListEntry).where(
            ListEntry.user_id == user.id,
            ListEntry.perfume_id == perfume_id,
            ListEntry.list == list_name,
        )
    )
    session.commit()
