"""Run from backend: python -m unittest test_auth_email -v"""
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi import Depends, FastAPI
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from config import settings
from database.connection import Base, get_db
from database.models import User
from routers import auth, users
from utils.security import get_current_user, hash_password


class EmailAndResetTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        engine = create_async_engine("sqlite+aiosqlite://")
        self.addAsyncCleanup(engine.dispose)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.sessions = async_sessionmaker(engine, expire_on_commit=False)

        async with self.sessions.begin() as db:
            self.user = User(
                username="ivan",
                hashed_password=hash_password("oldpass123"),
                role="resident",
                fio="Иван Иванов",
                phone="+7 900 111-22-33",
                email="old@example.com",
                email_verified=False,
                status="approved",
            )
            self.other = User(
                username="petr",
                hashed_password=hash_password("otherpass123"),
                role="resident",
                fio="Пётр Петров",
                phone="+7 900 222-33-44",
                email="taken@example.com",
                email_verified=True,
                status="approved",
            )
            db.add_all([self.user, self.other])

        app = FastAPI()
        app.include_router(auth.router)
        app.include_router(users.router)

        async def session():
            async with self.sessions() as db:
                yield db

        async def current(db: AsyncSession = Depends(get_db)):
            return await db.get(User, self.user.id)

        app.dependency_overrides[get_db] = session
        app.dependency_overrides[get_current_user] = current
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")
        self.addAsyncCleanup(self.client.aclose)

    async def test_email_binding_and_password_reset_flow(self):
        secret = settings.password_system_authenication

        # 1. Forgot password must fail before email is verified
        r = await self.client.post("/auth/forgot-password", json={"identifier": "ivan", "secret_key": secret})
        self.assertEqual(r.status_code, 400)

        # 2. Cannot bind an email already verified by another account
        r = await self.client.post("/me/email/request", json={"email": "taken@example.com"})
        self.assertEqual(r.status_code, 409)

        # 3. Request verification code for a new email
        sent_codes = []

        async def fake_send_verify(to_email, code, ttl_minutes=15):
            sent_codes.append((to_email, code))

        with patch("routers.users.send_verification_email", side_effect=fake_send_verify):
            r = await self.client.post("/me/email/request", json={"email": "ivan.new@example.com"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(sent_codes), 1)
        target_email, verify_code = sent_codes[0]
        self.assertEqual(target_email, "ivan.new@example.com")

        # 4. Wrong code rejected
        r = await self.client.post("/me/email/confirm", json={"email": "ivan.new@example.com", "code": "000000"})
        if verify_code != "000000":
            self.assertEqual(r.status_code, 400)

        # 5. Correct code binds and verifies email
        r = await self.client.post("/me/email/confirm", json={"email": "ivan.new@example.com", "code": verify_code})
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertEqual(data["email"], "ivan.new@example.com")
        self.assertTrue(data["email_verified"])

        # 6. Now forgot-password succeeds and sends reset code
        reset_codes = []

        async def fake_send_reset(to_email, code, ttl_minutes=15):
            reset_codes.append((to_email, code))

        with patch("routers.auth.send_password_reset_email", side_effect=fake_send_reset):
            r = await self.client.post(
                "/auth/forgot-password",
                json={"identifier": "ivan.new@example.com", "secret_key": secret},
            )
        self.assertEqual(r.status_code, 200)
        self.assertIn("masked_email", r.json())
        self.assertEqual(len(reset_codes), 1)
        reset_code = reset_codes[0][1]

        # 7. Reset password with the received code
        r = await self.client.post(
            "/auth/reset-password",
            json={
                "identifier": "ivan",
                "code": reset_code,
                "new_password": "newstrongpassword",
                "secret_key": secret,
            },
        )
        self.assertEqual(r.status_code, 200)

        # 8. Old password fails, new password succeeds
        r_old = await self.client.post(
            "/auth/login",
            json={"username": "ivan", "password": "oldpass123", "secret_key": secret},
        )
        self.assertEqual(r_old.status_code, 401)

        r_new = await self.client.post(
            "/auth/login",
            json={"username": "ivan", "password": "newstrongpassword", "secret_key": secret},
        )
        self.assertEqual(r_new.status_code, 200)
