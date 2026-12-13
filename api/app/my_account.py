"""Deleting an account, and everything that belongs to it."""

from fastapi import APIRouter, Response
from sqlalchemy import delete, exists, select

from app import sessions
from app.models import LoginToken, Note, Perfume, PerfumeNote, User
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/account", tags=["account"])


@router.delete("", status_code=204, responses={401: {}})
def delete_account(response: Response, user: CurrentUser, session: SessionDep) -> None:
    """Delete the signed-in user for good. There is no undo."""
    # Which notes their own perfumes use. Ask now: afterwards the links are gone.
    note_ids = session.scalars(
        select(PerfumeNote.note_id).join(Perfume).where(Perfume.owner_id == user.id)
    ).all()

    # Sign-in links are filed under the address, not the user. An unused one left behind
    # would open a new account.
    session.execute(delete(LoginToken).where(LoginToken.email == user.email))
    # The database deletes the rest: every table pointing at a user says ON DELETE CASCADE.
    session.execute(delete(User).where(User.id == user.id))
    # Notes are shared, so they have no owner. Remove the ones nothing else uses.
    session.execute(
        delete(Note).where(Note.id.in_(note_ids), ~exists().where(PerfumeNote.note_id == Note.id))
    )
    session.commit()

    response.delete_cookie(sessions.COOKIE)
