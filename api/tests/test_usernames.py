from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app import accounts, config, usernames
from app.models import User
from tests.test_my_perfumes import sign_in

URL = "/api/my/account"
ORIGIN = {"origin": config.app_url()}


def rename(client: TestClient, name: object) -> Any:
    return client.patch(URL, json={"username": name}, headers=ORIGIN)


def test_a_new_account_is_named_from_its_email(session: Session) -> None:
    user = accounts.find_or_create(session, "Rajan.Mali+test@example.com")
    session.commit()

    assert user.username == "rajan-mali-test"


def test_a_taken_or_reserved_name_gets_a_number(session: Session) -> None:
    first = accounts.find_or_create(session, "sam@example.com")
    session.commit()
    second = accounts.find_or_create(session, "sam@other.org")
    reserved = accounts.find_or_create(session, "wheel@example.com")
    short = accounts.find_or_create(session, "a@example.com")
    session.commit()

    assert (first.username, second.username) == ("sam", "sam-2")
    assert reserved.username == "wheel-2"
    assert short.username == "member"


def test_me_includes_the_username(client: TestClient, session: Session) -> None:
    user = sign_in(client, session, "a@example.com")

    assert client.get("/api/auth/me").json()["username"] == user.username


def test_a_user_can_rename_themselves(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")

    response = rename(client, "  Rajan-M  ")

    assert response.status_code == 200
    assert response.json()["username"] == "rajan-m"
    assert client.get("/api/auth/me").json()["username"] == "rajan-m"


def test_keeping_your_own_name_is_fine(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    rename(client, "rajan")

    assert rename(client, "rajan").status_code == 200


def test_a_name_someone_has_is_refused(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")
    assert rename(client, "rajan").status_code == 200
    other = sign_in(client, session, "b@example.com")

    response = rename(client, "rajan")

    assert response.status_code == 409
    assert response.json()["detail"] == "That username is taken"
    assert other.username != "rajan"


def test_a_name_the_site_uses_is_refused(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")

    for name in ("wheel", "demo", "sign-in", "api"):
        assert rename(client, name).status_code == 422


def test_bad_names_are_refused(client: TestClient, session: Session) -> None:
    user = sign_in(client, session, "a@example.com")
    bad = ["ab", "x" * 31, "-rajan", "rajan-", "ra jan", "raj/an", "raj.an", "rajän", "", 5, None]

    for name in bad:
        assert rename(client, name).status_code == 422, name

    assert client.get("/api/auth/me").json()["username"] == user.username


def test_only_the_username_can_be_sent(client: TestClient, session: Session) -> None:
    sign_in(client, session, "a@example.com")

    response = client.patch(URL, json={"username": "rajan", "email": "x@y.z"}, headers=ORIGIN)

    assert response.status_code == 422


def test_signed_out_cannot_rename(client: TestClient) -> None:
    assert rename(client, "rajan").status_code == 401


def test_the_database_refuses_a_bad_or_repeated_name(session: Session) -> None:
    session.add(User(email="a@example.com", username="rajan"))
    session.commit()
    session.add(User(email="b@example.com", username="rajan"))
    try:
        session.commit()
        raise AssertionError("a repeated username was stored")
    except IntegrityError:
        session.rollback()

    session.add(User(email="c@example.com", username="Not Valid"))
    try:
        session.commit()
        raise AssertionError("a bad username was stored")
    except IntegrityError:
        session.rollback()


def test_the_site_names_are_not_one_a_new_account_could_get(session: Session) -> None:
    assert all(usernames.is_taken(session, name) for name in usernames.RESERVED)
    assert not session.scalar(select(User).where(User.username.in_(usernames.RESERVED)))
