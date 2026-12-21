"""Accounts. Both ways of signing in prove who owns an email address, so it identifies them."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import usernames
from app.models import User


def find_or_create(session: Session, email: str, display_name: str | None = None) -> User:
    """The account for this address, made on first sign-in. The caller commits."""
    email = email.lower()
    user = session.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(email=email, username=usernames.from_email(session, email))
        session.add(user)
    user.display_name = user.display_name or display_name
    return user
