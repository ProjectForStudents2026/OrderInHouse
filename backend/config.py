import os
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")

MSK = timezone(timedelta(hours=3))
# С этого момента (18.12.2026, 10:50 МСК) демо-аккаунтам запрещено менять пароль —
# идёт презентация, доступы должны остаться рабочими.
DEMO_PASSWORD_LOCK_FROM = datetime(2026, 12, 18, 10, 50, tzinfo=MSK)
DEMO_USERNAMES = {"user", "admin"}


def password_change_locked(username: str) -> bool:
    return username in DEMO_USERNAMES and datetime.now(timezone.utc) >= DEMO_PASSWORD_LOCK_FROM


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
        self.gigachat_credentials = os.getenv("GIGACHAT_CREDENTIALS", "")
        self.gigachat_scope = os.getenv("GIGACHAT_SCOPE", "GIGACHAT_API_PERS")
        self.gigachat_verify_ssl = os.getenv("GIGACHAT_VERIFY_SSL_CERTS", "false").lower() == "true"
        self.gigachat_models = [
            model.strip()
            for model in os.getenv("GIGACHAT_MODEL", "GigaChat").split(",")
            if model.strip()
        ]
        self.mcp_url = os.getenv("MCP_URL", "")
        self.mcp_tools = [
            name.strip()
            for name in os.getenv("MCP_TOOLS", "execute_sql").split(",")
            if name.strip()
        ]
        self.cors_origins = [
            origin.strip()
            for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")
            if origin.strip()
        ]
        self.auto_approve_registrations = os.getenv("AUTO_APPROVE_REGISTRATIONS", "true").lower() == "true"
        self.dadata_api_key = os.getenv("DADATA_API_KEY", "")
        self.dadata_secret_key = os.getenv("DADATA_SECRET_KEY", "")
        self.smtp_host = os.getenv("SMTP_HOST", "mailpit").strip()
        self.smtp_port = int(os.getenv("SMTP_PORT", "1025"))
        self.smtp_user = os.getenv("SMTP_USER", "").strip()
        self.smtp_password = os.getenv("SMTP_PASSWORD", "")
        self.smtp_from = os.getenv("SMTP_FROM", "Ясный Дом <noreply@yasnydom.local>").strip()
        self.smtp_use_tls = os.getenv("SMTP_USE_TLS", "false").lower() == "true"
        self.smtp_use_ssl = os.getenv("SMTP_USE_SSL", "false").lower() == "true"


settings = Settings()
