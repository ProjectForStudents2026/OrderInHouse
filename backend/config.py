import os
from pathlib import Path

from dotenv import load_dotenv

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
        self.password_system_authenication = os.getenv("PASSWORD_SYSTEM_AUTHENICATION", "")
        self.dadata_api_key = os.getenv("DADATA_API_KEY", "")


settings = Settings()
