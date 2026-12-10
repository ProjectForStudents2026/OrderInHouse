import os
from pathlib import Path

from dotenv import load_dotenv

# .env лежит рядом с этим файлом (backend/.env).
# В Docker он не копируется в образ — переменные приходят из env_file, а load_dotenv их не перезаписывает.
load_dotenv(Path(__file__).resolve().parent / ".env")


class Settings:
    def __init__(self) -> None:
        self.dev_mode = os.getenv("DEV_MODE", "true").lower() == "true"
        self.postgres_url = (
            f"postgresql+asyncpg://{os.getenv('POSTGRES_USER', '')}:{os.getenv('POSTGRES_PASSWORD', '')}"
            f"@{os.getenv('POSTGRES_HOST', 'localhost')}:{os.getenv('POSTGRES_PORT', '5432')}"
            f"/{os.getenv('POSTGRES_DB', '')}"
        )
        self.jwt_secret = os.getenv("JWT_SECRET", "")
        self.jwt_algorithm = os.getenv("JWT_ALGORITHM", "HS256")
        self.access_token_expire_minutes = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
        self.port = int(os.getenv("PORT_FASTAPI", "8000"))
        self.cors_origins = [
            origin.strip()
            for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
            if origin.strip()
        ]


settings = Settings()
