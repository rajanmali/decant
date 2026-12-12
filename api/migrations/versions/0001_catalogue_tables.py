"""catalogue tables

Revision ID: 0001
Revises:
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: str | None = None


def upgrade() -> None:
    op.create_table(
        "houses",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("country", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_houses")),
        sa.UniqueConstraint("name", name=op.f("uq_houses_name")),
    )
    op.create_table(
        "notes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("material_family", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_notes")),
        sa.UniqueConstraint("name", name=op.f("uq_notes_name")),
    )
    op.create_table(
        "perfumes",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("external_id", sa.Text(), nullable=True),
        sa.Column("house_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("year", sa.Integer(), nullable=True),
        sa.Column("concentration", sa.Text(), nullable=True),
        sa.Column("family", sa.Text(), nullable=False),
        sa.Column("secondary_family", sa.Text(), nullable=True),
        sa.Column("seasons", postgresql.ARRAY(sa.Text()), server_default="{}", nullable=False),
        sa.Column("times_of_day", postgresql.ARRAY(sa.Text()), server_default="{}", nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(["house_id"], ["houses.id"], name=op.f("fk_perfumes_house_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_perfumes")),
        sa.UniqueConstraint("external_id", name=op.f("uq_perfumes_external_id")),
    )
    op.create_index(op.f("ix_perfumes_house_id"), "perfumes", ["house_id"], unique=False)
    op.create_table(
        "perfume_notes",
        sa.Column("perfume_id", sa.Integer(), nullable=False),
        sa.Column("note_id", sa.Integer(), nullable=False),
        sa.Column("layer", sa.String(length=16), nullable=False),
        sa.CheckConstraint(
            "layer IN ('top', 'heart', 'base', 'unspecified')", name=op.f("ck_perfume_notes_layer")
        ),
        sa.ForeignKeyConstraint(["note_id"], ["notes.id"], name=op.f("fk_perfume_notes_note_id")),
        sa.ForeignKeyConstraint(
            ["perfume_id"],
            ["perfumes.id"],
            name=op.f("fk_perfume_notes_perfume_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("perfume_id", "note_id", "layer", name=op.f("pk_perfume_notes")),
    )


def downgrade() -> None:
    op.drop_table("perfume_notes")
    op.drop_index(op.f("ix_perfumes_house_id"), table_name="perfumes")
    op.drop_table("perfumes")
    op.drop_table("notes")
    op.drop_table("houses")
