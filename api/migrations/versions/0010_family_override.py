"""family override: where a user says a perfume sits on their wheel

Revision ID: 0010
Revises: 0009
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0010"
down_revision: str | None = "0009"

FAMILIES = (
    "'Floral', 'Soft Floral', 'Floral Amber', 'Soft Amber', 'Amber', 'Woody Amber', "
    "'Woods', 'Mossy Woods', 'Dry Woods', 'Aromatic', 'Citrus', 'Water', 'Green', 'Fruity'"
)


def upgrade() -> None:
    op.add_column("user_perfumes", sa.Column("family_override", sa.Text(), nullable=True))
    op.create_check_constraint(
        op.f("ck_user_perfumes_family_override"),
        "user_perfumes",
        f"family_override IN ({FAMILIES})",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_user_perfumes_family_override"), "user_perfumes")
    op.drop_column("user_perfumes", "family_override")
