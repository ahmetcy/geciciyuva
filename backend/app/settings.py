import os
import secrets
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import quote

from dotenv import dotenv_values

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


@dataclass(frozen=True)
class Settings:
    database_url: str
    redis_url: str | None
    redis_namespace: str
    jwt_secret: str
    access_ttl: int
    refresh_ttl: int
    secure_cookie: bool
    seed_demo: bool
    demo_password: str | None
    cors_origins: tuple[str, ...]
    cache_ttl: int
    api_limit: int
    login_limit: int
    register_limit: int
    refresh_limit: int
    recommendations_limit: int
    scheduling_limit: int


def load_settings() -> Settings:
    config = {**dotenv_values(ENV_FILE), **os.environ}

    def number(name, default):
        value = int(config.get(name, default))
        if value <= 0:
            raise ValueError(f"{name} pozitif olmalıdır.")
        return value

    user = quote(config.get("POSTGRES_USER") or "geciciyuva", safe="")
    password = quote(config.get("POSTGRES_PASSWORD") or "geciciyuva", safe="")
    database = quote(config.get("POSTGRES_DB") or "geciciyuva", safe="")
    database_url = config.get("DATABASE_URL") or f"postgresql+psycopg://{user}:{password}@127.0.0.1:5432/{database}"
    redis_url = config.get("REDIS_URL")
    if redis_url is None and config.get("REDIS_PASSWORD"):
        redis_password = quote(config["REDIS_PASSWORD"], safe="")
        redis_url = f"redis://:{redis_password}@127.0.0.1:6379/0"
    if config.get("REDIS_ENABLED", "1") == "0":
        redis_url = None
    demo = (config.get("SEED_DEMO") or "1").lower() in {"1", "true"}
    secret = config.get("JWT_SECRET")
    if (secret and len(secret.encode()) < 32) or (not demo and not secret):
        raise ValueError("JWT_SECRET en az 32 bayt olmalıdır.")
    origins = config.get("CORS_ORIGINS") or "http://localhost:5173,http://127.0.0.1:5173"
    return Settings(
        database_url=database_url,
        redis_url=redis_url or None,
        redis_namespace=config.get("REDIS_NAMESPACE") or "geciciyuva",
        jwt_secret=secret or secrets.token_urlsafe(48),
        access_ttl=number("JWT_ACCESS_SECONDS", 900),
        refresh_ttl=number("JWT_REFRESH_SECONDS", 604800),
        secure_cookie=(config.get("AUTH_COOKIE_SECURE") or "0").lower() in {"1", "true"},
        seed_demo=demo,
        demo_password=config.get("DEMO_PASSWORD"),
        cors_origins=tuple(origin.strip() for origin in origins.split(",") if origin.strip()),
        cache_ttl=number("RECOMMENDATION_CACHE_SECONDS", 90),
        api_limit=number("RATE_API_PER_MINUTE", 300),
        login_limit=number("RATE_LOGIN_PER_MINUTE", 8),
        register_limit=number("RATE_REGISTER_PER_MINUTE", 5),
        refresh_limit=number("RATE_REFRESH_PER_MINUTE", 30),
        recommendations_limit=number("RATE_RECOMMENDATIONS_PER_MINUTE", 30),
        scheduling_limit=number("RATE_SCHEDULING_PER_MINUTE", 8),
    )
