"""add user email

Revision ID: 0004_add_user_email
Revises: 0003_add_user_phone
Create Date: 2026-12-10 14:00:00.000000

Электронная почта пользователя для личного кабинета.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '0004_add_user_email'
down_revision: Union[str, None] = '0003_add_user_phone'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('users', sa.Column('email', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'email')
