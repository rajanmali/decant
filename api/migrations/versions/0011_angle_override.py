"""angle override: a user's wheel position becomes an angle instead of a family name

Nothing in the app could set family_override yet, so there are no values to carry over.

Revision ID: 0011
Revises: 0010
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0011"
down_revision: str | None = "0010"

FAMILIES = (
    "'Floral', 'Soft Floral', 'Floral Amber', 'Soft Amber', 'Amber', 'Woody Amber', "
    "'Woods', 'Mossy Woods', 'Dry Woods', 'Aromatic', 'Citrus', 'Water', 'Green', 'Fruity'"
)


def upgrade() -> None:
    op.drop_constraint(op.f("ck_user_perfumes_family_override"), "user_perfumes")
    op.drop_column("user_perfumes", "family_override")
    op.add_column("user_perfumes", sa.Column("angle_override", sa.Float(), nullable=True))
    op.create_check_constraint(
        op.f("ck_user_perfumes_angle_override"),
        "user_perfumes",
        "angle_override >= 0 AND angle_override < 360",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_user_perfumes_angle_override"), "user_perfumes")
    op.drop_column("user_perfumes", "angle_override")
    op.add_column("user_perfumes", sa.Column("family_override", sa.Text(), nullable=True))
    op.create_check_constraint(
        op.f("ck_user_perfumes_family_override"),
        "user_perfumes",
        f"family_override IN ({FAMILIES})",
    )
