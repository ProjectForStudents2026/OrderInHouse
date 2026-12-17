import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config import settings
from routers import (
    address,
    admin,
    announcements,
    auth,
    bot,
    chat,
    executors,
    finance,
    houses,
    notifications,
    requests,
    uploads,
    users,
    works,
)
from utils import mcp_client
from utils.bot import load_schema, probe_models
from utils.seed_demo import seed_demo_users

import uvicorn


@asynccontextmanager
async def lifespan(app: FastAPI):
    await seed_demo_users()
    await mcp_client.start()
    await load_schema()
    asyncio.create_task(probe_models())
    yield
    await mcp_client.stop()


TAGS_METADATA = [
    {"name": "Авторизация", "description": "Регистрация и вход в систему, выдача JWT-токена."},
    {"name": "Адреса", "description": "Подсказки адреса (город, улица, дом) для форм регистрации и добавления домов."},
    {"name": "Пользователи", "description": "Данные текущего авторизованного пользователя."},
    {"name": "Дома", "description": "Дома в управлении компании: список и создание."},
    {"name": "Объявления", "description": "Лента новостей и уведомлений УК для жильцов дома."},
    {"name": "Финансы", "description": "Баланс дома, услуги, личный кабинет жильца и выгрузка отчёта в PDF."},
    {"name": "Заявки", "description": "Подача заявок жильцами и отслеживание их статусов."},
    {"name": "Работы", "description": "План работ и смета по дому."},
    {"name": "ИИ-бот", "description": "Ответы на вопросы жильцов по данным дома."},
    {"name": "Чат", "description": "Переписка жильца с управляющей компанией. Переписку начинает УК; жилец отвечает."},
    {"name": "Администрирование", "description": "Управление домом: заявки жильцов, платежи и работы (только администратор УК)."},
    {"name": "Исполнители", "description": "Справочник исполнителей (мастеров) дома: управление списком подрядчиков (только администратор УК)."},
    {"name": "Уведомления", "description": "Адресные уведомления пользователя и отметка о прочтении."},
    {"name": "Служебные", "description": "Служебные методы проверки работоспособности."},
]

app = FastAPI(
    title="Ясный Дом API",
    description="API веб-системы «Ясный Дом»: регистрация и авторизация пользователей, профиль и модули системы.",
    version="0.1.0",
    openapi_tags=TAGS_METADATA,
    docs_url="/docs" if settings.dev_mode else None,
    redoc_url="/redoc" if settings.dev_mode else None,
    openapi_url="/openapi.json" if settings.dev_mode else None,
    lifespan=lifespan,
)


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    errors = [
        {"field": ".".join(str(part) for part in error["loc"]), "message": error["msg"]}
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": "Ошибка валидации данных", "errors": errors},
    )


async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Внутренняя ошибка сервера"},
    )


app.add_exception_handler(RequestValidationError, validation_exception_handler)
app.add_exception_handler(Exception, unhandled_exception_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(address.router)
app.include_router(users.router)
app.include_router(houses.router)
app.include_router(announcements.router)
app.include_router(finance.router)
app.include_router(requests.router)
app.include_router(works.router)
app.include_router(bot.router)
app.include_router(chat.router)
app.include_router(admin.router)
app.include_router(executors.router)
app.include_router(notifications.router)

app.include_router(uploads.router)


@app.get("/health", tags=["Служебные"], summary="Проверка работоспособности")
async def health() -> dict:
    return {"status": "ok"}


if not settings.dev_mode:

    @app.get("/docs", include_in_schema=False)
    @app.get("/redoc", include_in_schema=False)
    @app.get("/openapi.json", include_in_schema=False)
    async def docs_forbidden() -> None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Доступ запрещён")


if __name__ == "__main__":

    uvicorn.run("main:app", host="0.0.0.0", port=settings.port, reload=settings.dev_mode)
