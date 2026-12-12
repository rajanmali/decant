"""own perfumes: who a perfume and a house belong to

Revision ID: 0005
Revises: 0004
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"


def upgrade() -> None:
    for table in ("houses", "perfumes"):
        op.add_column(table, sa.Column("owner_id", sa.Integer(), nullable=True))
        op.create_index(op.f(f"ix_{table}_owner_id"), table, ["owner_id"])
        op.create_foreign_key(
            op.f(f"fk_{table}_owner_id"),
            table,
            "users",
            ["owner_id"],
            ["id"],
            ondelete="CASCADE",
        )
    op.drop_constraint("uq_houses_name", "houses")
    op.create_unique_constraint(
        "uq_houses_name", "houses", ["name", "owner_id"], postgresql_nulls_not_distinct=True
    )


def downgrade() -> None:
    # Without owners, private entries would become public, so they are removed first.
    op.execute("DELETE FROM perfumes WHERE owner_id IS NOT NULL")
    op.execute("DELETE FROM houses WHERE owner_id IS NOT NULL")
    op.drop_constraint("uq_houses_name", "houses")
    op.create_unique_constraint("uq_houses_name", "houses", ["name"])
    for table in ("perfumes", "houses"):
        op.drop_constraint(op.f(f"fk_{table}_owner_id"), table, type_="foreignkey")
        op.drop_index(op.f(f"ix_{table}_owner_id"), table)
        op.drop_column(table, "owner_id")
