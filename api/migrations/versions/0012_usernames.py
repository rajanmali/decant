"""usernames: every account gets a name for the address of its pages

Accounts that already exist are named user-<id>, which is always free and always valid. They
can change it on their profile. The demo account is named demo.

Revision ID: 0012
Revises: 0011
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0012"
down_revision: str | None = "0011"

PATTERN = r"^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$"


def upgrade() -> None:
    op.add_column("users", sa.Column("username", sa.String(30), nullable=True))
    op.execute("UPDATE users SET username = 'user-' || id")
    op.execute("UPDATE users SET username = 'demo' WHERE is_demo")
    op.alter_column("users", "username", nullable=False)
    op.create_unique_constraint(op.f("uq_users_username"), "users", ["username"])
    op.create_check_constraint(op.f("ck_users_username"), "users", f"username ~ '{PATTERN}'")


def downgrade() -> None:
    op.drop_constraint(op.f("ck_users_username"), "users")
    op.drop_constraint(op.f("uq_users_username"), "users")
    op.drop_column("users", "username")
