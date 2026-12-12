"""Database connection settings and the base class every table model inherits from."""

import os
from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import Engine, MetaData, create_engine
from sqlalchemy.orm import DeclarativeBase, Session

DEFAULT_URL = "postgresql+psycopg://decant:decant@localhost:5432/decant"


def database_url() -> str:
    return os.environ.get("DATABASE_URL", DEFAULT_URL)


@lru_cache
def get_engine() -> Engine:
    """One pool of connections for the whole process, created on first use."""
    return create_engine(database_url(), pool_pre_ping=True)


def get_session() -> Iterator[Session]:
    """One session per request, closed when the request ends."""
    with Session(get_engine()) as session:
        yield session


class Base(DeclarativeBase):
    # Predictable names for indexes and constraints, so later migrations can refer to them.
    metadata = MetaData(
        naming_convention={
            "pk": "pk_%(table_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s",
            "uq": "uq_%(table_name)s_%(column_0_name)s",
            "ix": "ix_%(table_name)s_%(column_0_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
        }
    )
