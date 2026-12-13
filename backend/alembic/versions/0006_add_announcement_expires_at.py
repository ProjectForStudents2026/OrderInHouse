from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '0006_add_announcement_expires_at'
down_revision: Union[str, None] = '0005_add_user_avatar'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        'announcements',
        sa.Column('expires_at', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column('announcements', 'expires_at')
