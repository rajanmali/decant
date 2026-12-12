"""Server-side sessions: the browser holds a random value, the database holds its hash."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, Response
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app import config
from app.db import get_session
from app.models import LoginSession, User

COOKIE = "decant_session"
LIFETIME = timedelta(days=30)

SessionDep = Annotated[Session, Depends(get_session)]


def new_secret() -> str:
    return secrets.token_urlsafe(32)  # 256 bits


def hashed(secret: str) -> str:
    # A plain hash is enough: unlike a password, the value is too random to guess.
    return hashlib.sha256(secret.encode()).hexdigest()


def start(session: Session, user: User, response: Response) -> None:
    """Sign the user in on this browser. The caller commits."""
    value = new_secret()
    expires = datetime.now(UTC) + LIFETIME
    session.add(LoginSession(token_hash=hashed(value), user=user, expires_at=expires))
    response.set_cookie(
        COOKIE,
        value,
        max_age=int(LIFETIME.total_seconds()),
        httponly=True,  # JavaScript cannot read it
        secure=config.app_url().startswith("https://"),
        samesite="lax",
    )


def end(session: Session, value: str | None, response: Response) -> None:
    if value:
        session.execute(delete(LoginSession).where(LoginSession.token_hash == hashed(value)))
    response.delete_cookie(COOKIE)


def optional_user(
    session: SessionDep, value: Annotated[str | None, Cookie(alias=COOKIE)] = None
) -> User | None:
    """Dependency for public routes that show a signed-in user a little more."""
    if not value:
        return None
    return session.scalar(
        select(User)
        .join(LoginSession)
        .where(
            LoginSession.token_hash == hashed(value),
            LoginSession.expires_at > datetime.now(UTC),
        )
    )


OptionalUser = Annotated[User | None, Depends(optional_user)]


def current_user(user: OptionalUser) -> User:
    """Dependency for any route that needs a signed-in user."""
    if user is None:
        raise HTTPException(status_code=401, detail="Not signed in")
    return user


CurrentUser = Annotated[User, Depends(current_user)]
