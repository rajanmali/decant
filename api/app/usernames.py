"""Usernames: the name in the address of your pages, like /rajan/collection."""

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User

# Names the site uses for its own pages, so a username can never hide one.
RESERVED = frozenset(
    {
        "add", "admin", "api", "about", "account", "apple-icon", "collection", "decant",
        "demo", "demo-user", "edit", "favicon", "help", "icon", "login", "logout", "manifest", "me",
        "my", "new", "perfumes", "privacy", "profile", "robots", "settings", "sign-in",
        "sign-out", "signin", "signout", "signup", "sitemap", "static", "support",
        "terms", "user", "users", "wear-log", "wears", "wheel",
    }
)  # fmt: skip


def is_taken(session: Session, name: str) -> bool:
    return (
        name in RESERVED or session.scalar(select(User.id).where(User.username == name)) is not None
    )


def from_email(session: Session, email: str) -> str:
    """A free username made from the part of the address before the @."""
    base = re.sub(r"[^a-z0-9]+", "-", email.split("@")[0].lower()).strip("-")[:24]
    if len(base) < 3:
        base = "member"
    name, number = base, 1
    while is_taken(session, name):
        number += 1
        name = f"{base}-{number}"
    return name
