"""Database connection settings and the base class every table model inherits from."""

import os

from sqlalchemy import MetaData
from sqlalchemy.orm import DeclarativeBase

DEFAULT_URL = "postgresql+psycopg://decant:decant@localhost:5432/decant"


def database_url() -> str:
    return os.environ.get("DATABASE_URL", DEFAULT_URL)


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
