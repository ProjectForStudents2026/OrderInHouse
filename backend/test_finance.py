"""Run from backend: python -m unittest test_finance (test dependencies: pypdf, aiosqlite).

Set YD_TEST_POSTGRES_URL to a disposable asyncpg database to also test row locks.
Each PostgreSQL test uses its own temporary schema; the application database is not used.
"""
import asyncio
import io
import os
import unittest
from datetime import date, timedelta
from uuid import uuid4

import httpx
from fastapi import FastAPI
from pypdf import PdfReader
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from config import msk_today
from database.connection import Base, get_db
from database.models import BudgetItem, House, Payment, User, Work
from routers import admin, finance
from utils.finance import month_bounds, treasury
from utils.report import build_table_pdf
from utils.security import get_current_user


def pages(data):
    return [p.extract_text() for p in PdfReader(io.BytesIO(data)).pages]


class ExportTest(unittest.TestCase):
    def test_long_cyrillic_table(self):
        result = pages(build_table_pdf("Заявки", "Ясный Дом", ["№", "Описание"], [
            [i, f"Ёлочная улица <дом> & ремонт {i}: 125 ₽"] for i in range(100)
        ]))
        self.assertGreater(len(result), 1)
        self.assertTrue(all("Описание" in page for page in result))
        self.assertIn("Ёлочная улица <дом> & ремонт 99: 125 ₽", result[-1])


class FinanceTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        url = os.environ.get("YD_TEST_POSTGRES_URL")
        opts = {}
        if url:
            schema = "yd_test_" + uuid4().hex
            control = create_async_engine(url)
            async with control.begin() as conn:
                await conn.execute(text(f"CREATE SCHEMA {schema}"))

            async def cleanup():
                async with control.begin() as conn:
                    await conn.execute(text(f"DROP SCHEMA {schema} CASCADE"))
                await control.dispose()

            self.addAsyncCleanup(cleanup)
            opts = {"server_settings": {"search_path": schema}}
        engine = create_async_engine(url or "sqlite+aiosqlite://", connect_args=opts)
        self.addAsyncCleanup(engine.dispose)
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        self.sessions = async_sessionmaker(engine, expire_on_commit=False)
        today = msk_today()
        start, end = month_bounds(today)
        async with self.sessions.begin() as db:
            h = House(id=1, address="ул. Примерная, д. 5", apartments_count=4, monthly_fee=100)
            self.actor = User(house=h, username="test", hashed_password="-", fio="Пётр Ёлкин",
                              role="admin", apartment_number="2")
            db.add_all([h, self.actor, House(id=2, address="Другой дом")])
            await db.flush()
            for house, apt, day, amount in [(1, "2", today, 70), (1, "2", today, 50),
                                            (1, "2", start - timedelta(days=1), 30),
                                            (1, "2", end, 20), (2, "2", today, 999)]:
                db.add(Payment(house_id=house, apartment_number=apt, paid_at=day, amount=amount))
            for i, cost in enumerate([100, 100, 170, 171], 1):
                db.add(Work(id=i, house_id=1, title=f"Работа {i}", description="",
                            planned_date=today, cost=cost))
            db.add(BudgetItem(house_id=1, name="Ремонт лифта", period="ежемесячно",
                              cost_price=40, margin=4))
        app = FastAPI()
        app.include_router(admin.router)
        app.include_router(finance.router)

        async def session():
            async with self.sessions() as db:
                yield db

        app.dependency_overrides[get_db] = session
        app.dependency_overrides[get_current_user] = lambda: self.actor
        self.client = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")
        self.addAsyncCleanup(self.client.aclose)

    async def complete(self, work_id):
        return (await self.client.patch(f"/admin/works/{work_id}", json={"status": "completed"})).status_code

    async def test_reports(self):
        for path in ["/finance/report.pdf", "/finance/export.pdf"]:
            response = await self.client.get(path, params={"house_id": 1})
            self.assertEqual(response.status_code, 200)
            self.assertIn("filename*=UTF-8''", response.headers["content-disposition"])
            report = pages(response.content)[0]
            for expected in ["ул. Примерная, д. 5", "Оплачено 1 из 4", "120 ₽", "44 ₽", "6 ₽", "Работа 4"]:
                self.assertIn(expected, report)
            self.assertNotIn(self.actor.fio, report)
        receipt = pages((await self.client.get("/me/receipt.pdf")).content)[0]
        for expected in [self.actor.fio, "Услуги по дому", "Оплачено за период 120 ₽", "К доплате 0 ₽"]:
            self.assertIn(expected, receipt)
        account = (await self.client.get("/me/finance")).json()
        self.assertEqual((account["amount_due"], account["paid_this_month"]), (0, 120))
        for path in ["payments", "requests"]:
            response = await self.client.get(f"/admin/{path}/export.pdf", params={"house_id": 1})
            self.assertIn("Примерная", pages(response.content)[0])

    async def test_debit_boundary(self):
        self.assertEqual(await self.complete(4), 409)
        async with self.sessions() as db:
            self.assertEqual((await db.get(Work, 4)).status, "planned")
            self.assertEqual(await treasury(db, 1), 170)
        self.assertEqual(await self.complete(3), 200)
        self.assertEqual(await self.complete(3), 200)
        self.assertEqual(await self.complete(1), 409)
        async with self.sessions() as db:
            self.assertEqual(await treasury(db, 1), 0)
            self.assertEqual(await treasury(db, 2), 999)

    @unittest.skipUnless(os.environ.get("YD_TEST_POSTGRES_URL"), "requires PostgreSQL row locks")
    async def test_competing_debits(self):
        self.assertEqual(sorted(await asyncio.gather(self.complete(1), self.complete(2))), [200, 409])
        async with self.sessions() as db:
            self.assertEqual(await treasury(db, 1), 70)
