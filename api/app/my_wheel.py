"""A user's scent wheel: the perfumes on their lists, each with its place on the ring."""

from typing import cast

from fastapi import APIRouter
from sqlalchemy import select
from sqlalchemy.orm import joinedload

from app.models import LISTS, House, ListEntry, Perfume, UserPerfume
from app.perfumes import summary, visible_to
from app.schemas import ListName, MyWheel, WheelItem
from app.sessions import CurrentUser, SessionDep
from app.wheel import FAMILIES, Family, wheel_angle

router = APIRouter(prefix="/api/my/wheel", tags=["wheel"])


@router.get("", responses={401: {}})
def my_wheel(user: CurrentUser, session: SessionDep) -> MyWheel:
    """Every perfume on any of this user's lists. The page chooses which lists to show."""
    entries = session.scalars(
        select(ListEntry)
        .join(ListEntry.perfume)
        .join(Perfume.house)
        .where(ListEntry.user_id == user.id, visible_to(user))
        .options(joinedload(ListEntry.perfume).joinedload(Perfume.house))
        .order_by(House.name, Perfume.name, Perfume.id)
    )
    moved = session.execute(
        select(UserPerfume.perfume_id, UserPerfume.family_override).where(
            UserPerfume.user_id == user.id, UserPerfume.family_override.is_not(None)
        )
    )
    overrides = {perfume_id: family for perfume_id, family in moved}
    # One row per perfume and list comes back; group them into one item per perfume.
    items: dict[int, WheelItem] = {}
    for entry in entries:
        item = items.get(entry.perfume_id)
        if item is None:
            perfume = entry.perfume
            override = overrides.get(perfume.id)
            family = override or perfume.wheel_family
            # An override says exactly where it goes, so there is no leaning after that.
            secondary = None if override else perfume.wheel_secondary_family
            item = WheelItem(
                perfume=summary(perfume),
                family=cast(Family, family),
                wheel_secondary_family=secondary,
                lists=[],
                angle=wheel_angle(family, secondary),
            )
            items[entry.perfume_id] = item
        item.lists.append(cast(ListName, entry.list))  # the database allows no other
    for item in items.values():
        item.lists.sort(key=LISTS.index)
    return MyWheel(families=list(FAMILIES), items=list(items.values()))
