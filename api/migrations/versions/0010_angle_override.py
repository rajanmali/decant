"""angle override: where a user has put a perfume on their wheel

Revision ID: 0010
Revises: 0009
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0010"
down_revision: str | None = "0009"


def upgrade() -> None:
    op.add_column("user_perfumes", sa.Column("angle_override", sa.Float(), nullable=True))
    op.create_check_constraint(
        op.f("ck_user_perfumes_angle_override"),
        "user_perfumes",
        "angle_override >= 0 AND angle_override < 360",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_user_perfumes_angle_override"), "user_perfumes")
    op.drop_column("user_perfumes", "angle_override")
