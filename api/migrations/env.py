"""Tells Alembic which database to change and what the models say it should look like."""

from alembic import context
from sqlalchemy import create_engine

from app import models  # noqa: F401  (importing registers the tables on Base)
from app.db import Base, database_url

# Tests pass their own URL; everything else uses DATABASE_URL.
url = context.config.get_main_option("sqlalchemy.url") or database_url()

with create_engine(url).connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
