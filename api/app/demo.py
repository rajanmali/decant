"""The demo account: a filled, read-only collection anyone can look round without signing up.

Run with: uv run python -m app.demo (after the importer). It starts the account afresh.
"""

from datetime import date, timedelta

from sqlalchemy import create_engine, delete, select
from sqlalchemy.orm import Session

from app.db import database_url
from app.models import ListEntry, OccasionTag, Perfume, User, UserPerfume, WearLog

# ".invalid" addresses can never receive mail, so nobody can sign in to this by email.
EMAIL = "demo@decant.invalid"

# Sample data, all from the dataset:
# (dataset id, lists, format, rating, occasions, days since each wear)
PERFUMES: list[tuple[str, list[str], str | None, int | None, list[str], list[int]]] = [
    ("creed-aventus", ["owned", "liked"], "decant", 4, ["work"], [2, 9]),
    ("armani-acqua-di-gio", ["owned"], "bottle", 3, ["work", "weekends"], [4]),
    ("acqua-di-parma-colonia-cologne", ["owned"], "sample", 4, ["weekends"], [11]),
    ("creed-green-irish-tweed", ["owned"], "sample", 3, ["work"], []),
    ("jo-malone-wood-sage-and-sea-salt", ["owned", "liked"], "bottle", 5, ["weekends"], [1, 8]),
    ("hermes-un-jardin-sur-le-nil", ["owned"], "decant", 4, ["weekends"], [15]),
    ("ysl-y-eau-de-toilette", ["owned"], "bottle", 3, ["work"], [6]),
    ("ysl-libre", ["owned"], "decant", 4, ["work", "evenings"], [3]),
    ("guerlain-shalimar", ["owned", "liked"], "sample", 5, ["special"], [20]),
    ("le-labo-santal-33", ["owned", "liked"], "decant", 5, ["weekends", "evenings"], [0, 7]),
    ("tom-ford-tobacco-vanille", ["owned"], "sample", 4, ["evenings"], [13]),
    ("tom-ford-tuscan-leather", ["tried"], None, 3, [], []),
    ("mfk-baccarat-rouge-540", ["wishlist", "tried"], None, 4, ["special"], []),
    ("byredo-gypsy-water", ["wishlist"], None, None, [], []),
    ("diptyque-philosykos-parfum", ["wishlist", "liked"], None, 4, [], []),
    ("hermes-eau-des-merveilles", ["tried"], None, 3, [], []),
]


def seed_demo(session: Session, today: date) -> None:
    """Replace the demo account with a fresh one. The caller commits."""
    # Deleting the user takes everything it owned with it, including its sessions.
    session.execute(delete(User).where(User.is_demo))
    user = User(email=EMAIL, username="demo-user", display_name="Demo", is_demo=True)
    session.add(user)
    session.flush()  # the database gives it an id

    wanted = [row[0] for row in PERFUMES]
    found = session.execute(
        select(Perfume.external_id, Perfume.id).where(Perfume.external_id.in_(wanted))
    )
    ids = {external_id: perfume_id for external_id, perfume_id in found}

    for external_id, lists, format_, rating, occasions, worn in PERFUMES:
        mine = {"user_id": user.id, "perfume_id": ids[external_id]}
        session.add_all([ListEntry(**mine, list=name) for name in lists])
        session.add(UserPerfume(**mine, format=format_, rating=rating))
        session.add_all([OccasionTag(**mine, occasion=name) for name in occasions])
        session.add_all([WearLog(**mine, worn_on=today - timedelta(days=ago)) for ago in worn])


def main() -> None:
    with Session(create_engine(database_url())) as session, session.begin():
        seed_demo(session, date.today())
    print("Demo account ready.")


if __name__ == "__main__":
    main()
