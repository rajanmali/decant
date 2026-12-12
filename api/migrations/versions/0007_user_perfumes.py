"""details: format, rating and note for a user's perfume

Revision ID: 0007
Revises: 0006
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"


def upgrade() -> None:
    op.create_table(
        "user_perfumes",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("perfume_id", sa.Integer(), nullable=False),
        sa.Column("format", sa.String(length=16), nullable=True),
        sa.Column("rating", sa.Integer(), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.CheckConstraint(
            "format IN ('bottle', 'decant', 'sample')", name=op.f("ck_user_perfumes_format")
        ),
        sa.CheckConstraint("rating BETWEEN 1 AND 5", name=op.f("ck_user_perfumes_rating")),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_user_perfumes_user_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["perfume_id"],
            ["perfumes.id"],
            name=op.f("fk_user_perfumes_perfume_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", "perfume_id", name=op.f("pk_user_perfumes")),
    )
    op.create_index(op.f("ix_user_perfumes_perfume_id"), "user_perfumes", ["perfume_id"])


def downgrade() -> None:
    op.drop_table("user_perfumes")
