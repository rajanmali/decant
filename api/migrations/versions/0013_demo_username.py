"""the demo account is named demo-user, since /demo is the page that starts the demo

Revision ID: 0013
Revises: 0012
"""

from alembic import op

revision: str = "0013"
down_revision: str | None = "0012"


def upgrade() -> None:
    op.execute("UPDATE users SET username = 'demo-user' WHERE is_demo")


def downgrade() -> None:
    op.execute("UPDATE users SET username = 'demo' WHERE is_demo")
