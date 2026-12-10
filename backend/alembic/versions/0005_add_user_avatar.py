"""add user avatar

Revision ID: 0005_add_user_avatar
Revises: 0004_add_user_email
Create Date: 2026-12-10 15:00:00.000000

Фото профиля пользователя (личный кабинет).
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '0005_add_user_avatar'
down_revision: Union[str, None] = '0004_add_user_email'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('avatar', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'avatar')
