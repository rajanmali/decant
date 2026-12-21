"""The tables: the catalogue, sign-in (users, sessions, links) and each user's lists."""

import secrets
from datetime import date, datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

LAYERS = ("top", "heart", "base", "unspecified")
LISTS = ("owned", "wishlist", "liked", "tried")
FORMATS = ("bottle", "decant", "sample")
OCCASIONS = ("work", "weekends", "evenings", "special")
# A username is 3 to 30 characters: lower-case letters, digits and hyphens, not starting or
# ending with a hyphen. The database checks the rule too, so a bug cannot store a bad name.
USERNAME_PATTERN = r"^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$"


def placeholder_username() -> str:
    """A name for an account that has not been given a real one yet, such as in tests."""
    return f"user-{secrets.token_hex(4)}"


class House(Base):
    __tablename__ = "houses"
    # One name once in the dataset, and once per user. Without the second part of this,
    # PostgreSQL would treat every empty owner as different and allow duplicates.
    __table_args__ = (UniqueConstraint("name", "owner_id", postgresql_nulls_not_distinct=True),)

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    # Empty for dataset houses. A house a user typed is theirs alone.
    owner_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    country: Mapped[str | None] = mapped_column(Text)

    perfumes: Mapped[list["Perfume"]] = relationship(back_populates="house")


class Perfume(Base):
    __tablename__ = "perfumes"

    id: Mapped[int] = mapped_column(primary_key=True)
    # The dataset's own id, so importing twice updates rows instead of duplicating them.
    external_id: Mapped[str | None] = mapped_column(Text, unique=True)
    house_id: Mapped[int] = mapped_column(ForeignKey("houses.id"), index=True)
    # Empty for dataset perfumes. Otherwise only this user may see it.
    owner_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(Text)
    year: Mapped[int | None]
    concentration: Mapped[str | None] = mapped_column(Text)
    family: Mapped[str] = mapped_column(Text)
    secondary_family: Mapped[str | None] = mapped_column(Text)
    # Where it sits on our wheel. `family` above keeps the dataset's own wording.
    wheel_family: Mapped[str] = mapped_column(Text)
    wheel_secondary_family: Mapped[str | None] = mapped_column(Text)
    seasons: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, server_default="{}")
    times_of_day: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, server_default="{}")
    description: Mapped[str | None] = mapped_column(Text)

    house: Mapped[House] = relationship(back_populates="perfumes")
    notes: Mapped[list["PerfumeNote"]] = relationship(
        back_populates="perfume", cascade="all, delete-orphan"
    )


class Note(Base):
    __tablename__ = "notes"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(Text, unique=True)
    material_family: Mapped[str | None] = mapped_column(Text)


class PerfumeNote(Base):
    """One note in one layer of one perfume's pyramid."""

    __tablename__ = "perfume_notes"
    __table_args__ = (CheckConstraint(f"layer IN {LAYERS}", name="layer"),)

    perfume_id: Mapped[int] = mapped_column(
        ForeignKey("perfumes.id", ondelete="CASCADE"), primary_key=True
    )
    note_id: Mapped[int] = mapped_column(ForeignKey("notes.id"), primary_key=True)
    layer: Mapped[str] = mapped_column(String(16), primary_key=True)

    perfume: Mapped[Perfume] = relationship(back_populates="notes")
    note: Mapped[Note] = relationship()


class User(Base):
    __tablename__ = "users"
    __table_args__ = (CheckConstraint(f"username ~ '{USERNAME_PATTERN}'", name="username"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(Text, unique=True)  # stored lower-cased
    display_name: Mapped[str | None] = mapped_column(Text)
    # The name in the address of their pages. Sign-in picks a good one; until then a random one.
    username: Mapped[str] = mapped_column(String(30), unique=True, default=placeholder_username)
    is_demo: Mapped[bool] = mapped_column(default=False, server_default="false")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ListEntry(Base):
    """One perfume on one of a user's lists."""

    __tablename__ = "list_entries"
    __table_args__ = (CheckConstraint(f"list IN {LISTS}", name="list"),)

    # The three together are the key, so a perfume is on a list once or not at all.
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    perfume_id: Mapped[int] = mapped_column(
        ForeignKey("perfumes.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    list: Mapped[str] = mapped_column(String(16), primary_key=True)
    added_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    perfume: Mapped[Perfume] = relationship()


class UserPerfume(Base):
    """What one user says about one perfume. Kept apart from which lists it is on."""

    __tablename__ = "user_perfumes"
    __table_args__ = (
        CheckConstraint(f"format IN {FORMATS}", name="format"),
        CheckConstraint("rating BETWEEN 1 AND 5", name="rating"),
        CheckConstraint("angle_override >= 0 AND angle_override < 360", name="angle_override"),
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    perfume_id: Mapped[int] = mapped_column(
        ForeignKey("perfumes.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    format: Mapped[str | None] = mapped_column(String(16))
    rating: Mapped[int | None]
    note: Mapped[str | None] = mapped_column(Text)
    # Where this user has put it on their wheel. Empty means where the data puts it.
    angle_override: Mapped[float | None]


class OccasionTag(Base):
    """One occasion a user would wear a perfume for."""

    __tablename__ = "occasion_tags"
    __table_args__ = (CheckConstraint(f"occasion IN {OCCASIONS}", name="occasion"),)

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    perfume_id: Mapped[int] = mapped_column(
        ForeignKey("perfumes.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    occasion: Mapped[str] = mapped_column(String(16), primary_key=True)


class WearLog(Base):
    """A day on which a user wore a perfume."""

    __tablename__ = "wear_logs"
    __table_args__ = (
        # One entry per perfume per day, so a double tap cannot log it twice.
        UniqueConstraint("user_id", "perfume_id", "worn_on"),
        CheckConstraint(f"occasion IN {OCCASIONS}", name="occasion"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    perfume_id: Mapped[int] = mapped_column(
        ForeignKey("perfumes.id", ondelete="CASCADE"), index=True
    )
    worn_on: Mapped[date]
    occasion: Mapped[str | None] = mapped_column(String(16))
    note: Mapped[str | None] = mapped_column(Text)

    perfume: Mapped[Perfume] = relationship()


class LoginSession(Base):
    """One signed-in browser. Only a hash of the cookie is kept."""

    __tablename__ = "sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))

    user: Mapped[User] = relationship()


class LoginToken(Base):
    """One emailed sign-in link."""

    __tablename__ = "login_tokens"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(Text, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
