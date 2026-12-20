"""Perfumes you might like, picked by the notes they share with the ones you own or like."""

from collections import defaultdict

from fastapi import APIRouter
from sqlalchemy import func, select
from sqlalchemy.orm import joinedload

from app.models import ListEntry, Note, Perfume, PerfumeNote
from app.perfumes import summary, visible_to
from app.schemas import MyRecommendations, Recommendation
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/recommendations", tags=["recommendations"])

TASTE_LISTS = ("owned", "liked")
MIN_SHARED = 2  # one shared note is too little to say anything
HOW_MANY = 10


@router.get("", responses={401: {}})
def my_recommendations(user: CurrentUser, session: SessionDep) -> MyRecommendations:
    """Perfumes on none of your lists, best match first, each with the notes that matched."""
    # 1. Your taste: every note in the perfumes you own or like.
    liked = select(ListEntry.perfume_id).where(
        ListEntry.user_id == user.id, ListEntry.list.in_(TASTE_LISTS)
    )
    based_on = session.scalar(select(func.count()).select_from(liked.distinct().subquery())) or 0
    taste = {
        note_id: name
        for note_id, name in session.execute(
            select(Note.id, Note.name)
            .join(PerfumeNote, PerfumeNote.note_id == Note.id)
            .where(PerfumeNote.perfume_id.in_(liked))
            .distinct()
        )
    }
    if not taste:
        return MyRecommendations(based_on=based_on, items=[])

    # 2. A note found in most perfumes (like musk) says little, so a shared note counts for
    #    1 divided by how many visible perfumes have it. Rarer notes count for more.
    uses = {
        note_id: count
        for note_id, count in session.execute(
            select(PerfumeNote.note_id, func.count(PerfumeNote.perfume_id.distinct()))
            .join(Perfume, Perfume.id == PerfumeNote.perfume_id)
            .where(PerfumeNote.note_id.in_(taste), visible_to(user))
            .group_by(PerfumeNote.note_id)
        )
    }

    # 3. Perfumes you can see that are on none of your lists, with the taste notes they have.
    on_a_list = select(ListEntry.perfume_id).where(ListEntry.user_id == user.id)
    shared: dict[int, set[int]] = defaultdict(set)
    for perfume_id, note_id in session.execute(
        select(PerfumeNote.perfume_id, PerfumeNote.note_id)
        .join(Perfume, Perfume.id == PerfumeNote.perfume_id)
        .where(PerfumeNote.note_id.in_(taste), visible_to(user), Perfume.id.not_in(on_a_list))
        .distinct()
    ):
        shared[perfume_id].add(note_id)

    # 4. Keep the ones with enough in common, and take the best few.
    def score(note_ids: set[int]) -> float:
        return sum(1 / uses[note_id] for note_id in note_ids)

    best = sorted(
        (id_ for id_, note_ids in shared.items() if len(note_ids) >= MIN_SHARED),
        key=lambda id_: (-score(shared[id_]), id_),
    )[:HOW_MANY]
    perfumes = {
        perfume.id: perfume
        for perfume in session.scalars(
            select(Perfume).where(Perfume.id.in_(best)).options(joinedload(Perfume.house))
        )
    }
    return MyRecommendations(
        based_on=based_on,
        items=[
            Recommendation(
                perfume=summary(perfumes[id_]),
                # The rarest notes first, since those are the real reason it matched.
                shared_notes=[
                    taste[note_id] for note_id in sorted(shared[id_], key=lambda n: uses[n])
                ],
            )
            for id_ in best
        ],
    )
