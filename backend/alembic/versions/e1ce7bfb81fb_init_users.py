"""init users

Revision ID: e1ce7bfb81fb
Revises: 
Create Date: 2026-12-08 09:50:31.398918

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'e1ce7bfb81fb'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('username', sa.String(length=64), nullable=False),
        sa.Column('hashed_password', sa.String(length=255), nullable=False),
        sa.Column('role', sa.String(length=16), nullable=False),
        sa.Column('fio', sa.String(length=255), nullable=False),
        sa.Column('city', sa.String(length=64), nullable=False),
        sa.Column('street', sa.String(length=128), nullable=False),
        sa.Column('house_number', sa.String(length=32), nullable=False),
        sa.Column('entrance', sa.String(length=16), nullable=False),
        sa.Column('apartment_number', sa.String(length=32), nullable=False),
        sa.Column('floor', sa.String(length=16), nullable=False),
        sa.Column('status', sa.String(length=16), nullable=False),
        sa.Column('agreement_accepted', sa.Boolean(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_users_username'), 'users', ['username'], unique=True)


def downgrade() -> None:
    op.drop_index(op.f('ix_users_username'), table_name='users')
    op.drop_table('users')
