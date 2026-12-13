"""occasions: what a user would wear a perfume for

Revision ID: 0008
Revises: 0007
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0008"
down_revision: str | None = "0007"


def upgrade() -> None:
    op.create_table(
        "occasion_tags",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("perfume_id", sa.Integer(), nullable=False),
        sa.Column("occasion", sa.String(length=16), nullable=False),
        sa.CheckConstraint(
            "occasion IN ('work', 'weekends', 'evenings', 'special')",
            name=op.f("ck_occasion_tags_occasion"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_occasion_tags_user_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["perfume_id"],
            ["perfumes.id"],
            name=op.f("fk_occasion_tags_perfume_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", "perfume_id", "occasion", name=op.f("pk_occasion_tags")),
    )
    op.create_index(op.f("ix_occasion_tags_perfume_id"), "occasion_tags", ["perfume_id"])


def downgrade() -> None:
    op.drop_table("occasion_tags")
