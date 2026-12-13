"""Shared test setup. Database tests need PostgreSQL running: docker compose up -d db"""

from collections.abc import Iterator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, make_url, text
from sqlalchemy.orm import Session

from app import ratelimit
from app.db import database_url, get_session
from app.main import app


@pytest.fixture(scope="session")
def test_url() -> str:
    """Create an empty database just for tests, leaving the development one alone."""
    url = make_url(database_url())
    name = f"{url.database}_test"
    admin = create_engine(url, isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        connection.execute(text(f'DROP DATABASE IF EXISTS "{name}" WITH (FORCE)'))
        connection.execute(text(f'CREATE DATABASE "{name}"'))
    admin.dispose()
    return url.set(database=name).render_as_string(hide_password=False)


@pytest.fixture(scope="session")
def alembic_config(test_url: str) -> Config:
    config = Config("alembic.ini")
    config.set_main_option("sqlalchemy.url", test_url)
    return config


@pytest.fixture(scope="session")
def engine(test_url: str, alembic_config: Config) -> Iterator[Engine]:
    """A database built by running the real migrations."""
    command.upgrade(alembic_config, "head")
    engine = create_engine(test_url)
    yield engine
    engine.dispose()


@pytest.fixture
def session(engine: Engine) -> Iterator[Session]:
    """A session whose changes are thrown away after each test."""
    with engine.connect() as connection:
        transaction = connection.begin()
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            yield session
        transaction.rollback()


@pytest.fixture
def client(session: Session) -> Iterator[TestClient]:
    """An API client that reads from the test database."""
    app.dependency_overrides[get_session] = lambda: session
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture(autouse=True)
def fresh_rate_limits() -> None:
    """Every test starts with nothing counted."""
    for limit in (ratelimit.searches, ratelimit.writes, ratelimit.sign_in_links):
        limit.reset()
