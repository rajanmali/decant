"""Where a user's owned perfumes leave gaps: seasons and occasions with nothing for them."""

from collections import Counter

from fastapi import APIRouter
from sqlalchemy import func, select

from app.models import OCCASIONS, ListEntry, OccasionTag, Perfume
from app.perfumes import visible_to
from app.schemas import Gap, MyGaps
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/gaps", tags=["gaps"])

SEASONS = ("spring", "summer", "autumn", "winter")


@router.get("", responses={401: {}})
def my_gaps(user: CurrentUser, session: SessionDep) -> MyGaps:
    """For each season and occasion, how many owned perfumes suit it. Zero is a gap."""
    owned = (ListEntry.user_id == user.id, ListEntry.list == "owned")

    season_lists = session.scalars(
        select(Perfume.seasons).join(ListEntry.perfume).where(*owned, visible_to(user))
    )
    season_counts = Counter(season for seasons in season_lists for season in set(seasons))

    # Only tags on perfumes the user owns count, so a tag left on a removed perfume does not.
    tagged = session.scalars(
        select(OccasionTag.occasion)
        .join(
            ListEntry,
            (ListEntry.user_id == OccasionTag.user_id)
            & (ListEntry.perfume_id == OccasionTag.perfume_id),
        )
        .where(OccasionTag.user_id == user.id, ListEntry.list == "owned")
    )
    occasion_counts = Counter(tagged)

    owned_total = session.scalar(select(func.count()).select_from(ListEntry).where(*owned))
    return MyGaps(
        owned=owned_total or 0,
        seasons=[Gap(name=name, count=season_counts[name]) for name in SEASONS],
        occasions=[Gap(name=name, count=occasion_counts[name]) for name in OCCASIONS],
    )
