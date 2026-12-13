"""wear log: what a user wore, and on which day

Revision ID: 0009
Revises: 0008
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: str | None = "0008"


def upgrade() -> None:
    op.create_table(
        "wear_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("perfume_id", sa.Integer(), nullable=False),
        sa.Column("worn_on", sa.Date(), nullable=False),
        sa.Column("occasion", sa.String(length=16), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.CheckConstraint(
            "occasion IN ('work', 'weekends', 'evenings', 'special')",
            name=op.f("ck_wear_logs_occasion"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_wear_logs_user_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["perfume_id"],
            ["perfumes.id"],
            name=op.f("fk_wear_logs_perfume_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_wear_logs")),
        sa.UniqueConstraint("user_id", "perfume_id", "worn_on", name=op.f("uq_wear_logs_user_id")),
    )
    op.create_index(op.f("ix_wear_logs_perfume_id"), "wear_logs", ["perfume_id"])


def downgrade() -> None:
    op.drop_table("wear_logs")
