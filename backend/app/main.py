import os
from contextlib import asynccontextmanager, contextmanager
from dataclasses import replace
from datetime import date
from hashlib import sha256
from secrets import token_urlsafe

from fastapi import FastAPI, Request
from fastapi.exception_handlers import request_validation_exception_handler
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.engine import make_url

from .api.v1 import router as v1_router
from .application.auth import Forbidden, Unauthorized
from .application.services import Conflict, NotFound
from .infrastructure.database import initialize_schema, make_engine
from .infrastructure.repository import SqlRepository
from .infrastructure.runtime import RateLimitExceeded, RateLimitUnavailable, Runtime
from .infrastructure.seed import DEMO_TODAY, seed_demo
from .infrastructure.tokens import TokenCodec, hasher
from .settings import Settings, load_settings


def create_app(
    database_url: str | None = None, *, demo: bool | None = None, today: date | None = None,
    config: Settings | None = None,
) -> FastAPI:
    config = config or load_settings()
    database_url = database_url or config.database_url
    if demo is None:
        demo = config.seed_demo
    demo_day = os.getenv("DEMO_TODAY")
    current_day = today or (date.fromisoformat(demo_day) if demo_day else DEMO_TODAY if demo else None)
    db_key = sha256(make_url(database_url).render_as_string(hide_password=True).encode()).hexdigest()[:16]
    runtime_config = replace(config, redis_namespace=f"{config.redis_namespace}:{db_key}")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = make_engine(database_url)
        runtime = Runtime(runtime_config)
        try:
            with engine.begin() as connection:
                initialize_schema(connection)
                if demo:
                    repo = SqlRepository(connection)
                    repo.lock_writes()
                    seed_demo(repo, config.demo_password)

            @contextmanager
            def open_repository():
                with engine.begin() as connection:
                    yield SqlRepository(connection)

            app.state.open_repository = open_repository
            app.state.demo_today = current_day
            app.state.settings = config
            app.state.runtime = runtime
            app.state.tokens = TokenCodec(config.jwt_secret)
            app.state.dummy_password_hash = hasher.hash(token_urlsafe(32))
            yield
        finally:
            runtime.close()
            engine.dispose()

    app = FastAPI(title="GeçiciYuva API", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware, allow_origins=list(config.cors_origins), allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "Authorization"],
    )

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, error: RequestValidationError):
        if request.url.path not in {"/api/v1/auth/login", "/api/v1/auth/register"}:
            return await request_validation_exception_handler(request, error)
        detail = [{key: issue[key] for key in ("loc", "msg", "type")} for issue in error.errors()]
        return JSONResponse(status_code=422, content={"detail": detail})

    @app.exception_handler(NotFound)
    async def not_found(_: Request, error: NotFound):
        return JSONResponse(status_code=404, content={"detail": str(error)})

    @app.exception_handler(Conflict)
    async def conflict(_: Request, error: Conflict):
        return JSONResponse(status_code=409, content={"detail": str(error)})

    @app.exception_handler(Unauthorized)
    async def unauthorized(_: Request, error: Unauthorized):
        return JSONResponse(status_code=401, content={"detail": str(error)}, headers={"WWW-Authenticate": "Bearer"})

    @app.exception_handler(Forbidden)
    async def forbidden(_: Request, error: Forbidden):
        return JSONResponse(status_code=403, content={"detail": str(error)})

    @app.exception_handler(RateLimitExceeded)
    async def rate_exceeded(_: Request, error: RateLimitExceeded):
        return JSONResponse(
            status_code=429, content={"detail": "Çok fazla istek gönderildi. Bir süre sonra tekrar deneyin."},
            headers={"Retry-After": str(error.retry_after)},
        )

    @app.exception_handler(RateLimitUnavailable)
    async def rate_unavailable(_: Request, __: RateLimitUnavailable):
        return JSONResponse(status_code=503, content={"detail": "İstek sınırı servisi geçici olarak kullanılamıyor."})

    app.include_router(v1_router, prefix="/api")
    return app


app = create_app()
