"""Sign-in routes. There are no passwords: a link is emailed instead."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from sqlalchemy import delete, func, select, update

from app import accounts, config, ratelimit, sessions
from app.email import EmailNotSent, send_sign_in_link
from app.models import LoginSession, LoginToken, User
from app.schemas import LinkRequest, TokenIn, UserOut
from app.sessions import CurrentUser, SessionDep

router = APIRouter(prefix="/api/auth", tags=["sign-in"])

LINK_LIFETIME = timedelta(minutes=15)
LIMIT_WINDOW = timedelta(minutes=15)
LINKS_PER_WINDOW = 5
DEMO_LIFETIME = timedelta(days=1)


def user_out(user: User) -> UserOut:
    return UserOut(
        email=user.email,
        username=user.username,
        display_name=user.display_name,
        is_demo=user.is_demo,
    )


@router.post("/email", status_code=202, responses={429: {}, 502: {}})
def request_link(body: LinkRequest, request: Request, session: SessionDep) -> None:
    """Email a sign-in link. The answer is the same whether or not an account exists."""
    # Two limits: this one stops one machine mailing many people, the one below stops
    # one person being mailed over and over.
    ratelimit.sign_in_links.check(ratelimit.client_ip(request))
    email = body.email.lower()
    now = datetime.now(UTC)

    session.execute(delete(LoginToken).where(LoginToken.expires_at < now - LIMIT_WINDOW))
    recent = session.scalar(
        select(func.count())
        .select_from(LoginToken)
        .where(LoginToken.email == email, LoginToken.created_at > now - LIMIT_WINDOW)
    )
    if (recent or 0) >= LINKS_PER_WINDOW:
        raise HTTPException(status_code=429, detail="Too many links requested. Try again later.")

    token = sessions.new_secret()
    session.add(
        LoginToken(
            email=email,
            token_hash=sessions.hashed(token),
            created_at=now,
            expires_at=now + LINK_LIFETIME,
        )
    )
    session.commit()

    # After "#" the token stays in the browser, so it never reaches a server log. The page
    # behind it needs a button press, so mail scanners that open links do not use it up.
    try:
        send_sign_in_link(email, f"{config.app_url()}/sign-in/verify#token={token}")
    except EmailNotSent:
        raise HTTPException(status_code=502, detail="The email could not be sent.") from None


@router.post("/email/verify", responses={400: {}})
def verify_link(body: TokenIn, response: Response, session: SessionDep) -> UserOut:
    now = datetime.now(UTC)
    # Marking it used and checking it is unused happen in one statement, so it works once.
    email = session.scalar(
        update(LoginToken)
        .where(
            LoginToken.token_hash == sessions.hashed(body.token),
            LoginToken.used_at.is_(None),
            LoginToken.expires_at > now,
        )
        .values(used_at=now)
        .returning(LoginToken.email)
    )
    if email is None:
        raise HTTPException(status_code=400, detail="This link has expired or been used.")

    user = accounts.find_or_create(session, email)
    sessions.start(session, user, response)
    session.commit()
    return user_out(user)


@router.get("/me", responses={401: {}})
def me(user: CurrentUser) -> UserOut:
    return user_out(user)


@router.post("/demo", responses={404: {}})
def try_demo(response: Response, session: SessionDep) -> UserOut:
    """Sign this browser in to the read-only demo account. Nobody has to sign up."""
    user = session.scalar(select(User).where(User.is_demo))
    if user is None:
        raise HTTPException(status_code=404, detail="There is no demo account")
    # Anyone can call this, so clear out the sessions that have run out.
    session.execute(
        delete(LoginSession).where(
            LoginSession.user_id == user.id, LoginSession.expires_at < datetime.now(UTC)
        )
    )
    sessions.start(session, user, response, DEMO_LIFETIME)
    session.commit()
    return user_out(user)


@router.post("/signout", status_code=204)
def sign_out(
    response: Response,
    session: SessionDep,
    value: Annotated[str | None, Cookie(alias=sessions.COOKIE)] = None,
) -> None:
    sessions.end(session, value, response)
    session.commit()
