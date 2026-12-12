"""wheel families

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"


def upgrade() -> None:
    op.add_column("perfumes", sa.Column("wheel_family", sa.Text(), nullable=False))
    op.add_column("perfumes", sa.Column("wheel_secondary_family", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("perfumes", "wheel_secondary_family")
    op.drop_column("perfumes", "wheel_family")
