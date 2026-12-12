"""lists: which perfumes a user has put where

Revision ID: 0006
Revises: 0005
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"


def upgrade() -> None:
    op.create_table(
        "list_entries",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("perfume_id", sa.Integer(), nullable=False),
        sa.Column("list", sa.String(length=16), nullable=False),
        sa.Column(
            "added_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False
        ),
        sa.CheckConstraint(
            "list IN ('owned', 'wishlist', 'liked', 'tried')", name=op.f("ck_list_entries_list")
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_list_entries_user_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["perfume_id"],
            ["perfumes.id"],
            name=op.f("fk_list_entries_perfume_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", "perfume_id", "list", name=op.f("pk_list_entries")),
    )
    op.create_index(op.f("ix_list_entries_perfume_id"), "list_entries", ["perfume_id"])


def downgrade() -> None:
    op.drop_table("list_entries")
