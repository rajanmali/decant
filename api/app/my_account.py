"""Deleting an account, and everything that belongs to it."""

from fastapi import APIRouter, HTTPException, Response
from sqlalchemy import delete, exists, select
from sqlalchemy.exc import IntegrityError

from app import sessions, usernames
from app.auth import user_out
from app.models import LoginToken, Note, Perfume, PerfumeNote, User
from app.schemas import UsernameIn, UserOut
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/my/account", tags=["account"])


@router.patch("", responses={401: {}, 403: {}, 409: {}, 422: {}})
def change_username(body: UsernameIn, user: CurrentUser, session: SessionDep) -> UserOut:
    """Rename the signed-in user. The name is for the address of their pages."""
    if body.username != user.username:
        if body.username in usernames.RESERVED:
            raise HTTPException(status_code=422, detail="That name is used by the site")
        user.username = body.username
        try:
            session.commit()
        except IntegrityError:
            # The unique constraint is the real check: two people can ask for a name at once.
            session.rollback()
            raise HTTPException(status_code=409, detail="That username is taken") from None
    return user_out(user)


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
