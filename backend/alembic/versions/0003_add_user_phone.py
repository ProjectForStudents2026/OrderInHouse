"""add user phone

Revision ID: 0003_add_user_phone
Revises: 0002_executors_notifications
Create Date: 2026-12-10 13:00:00.000000

Телефон пользователя для личного кабинета.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '0003_add_user_phone'
down_revision: Union[str, None] = '0002_executors_notifications'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('phone', sa.String(length=32), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'phone')
