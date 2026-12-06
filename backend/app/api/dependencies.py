from collections.abc import Iterator
from datetime import date
from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from ..application.auth import AuthService, Unauthorized
from ..application.ports import Repository
from ..application.services import HousingService
from ..domain.entities import AccountIdentity
from ..infrastructure.tokens import digest_token, hasher
from ..settings import Settings

bearer = HTTPBearer(auto_error=False)


def repository(request: Request) -> Iterator[Repository]:
    with request.app.state.open_repository() as repo:
        yield repo


Repo = Annotated[Repository, Depends(repository, scope="function")]


def service(request: Request, repo: Repo) -> HousingService:
    return HousingService(repo, request.app.state.demo_today or date.today(), request.app.state.runtime)


Service = Annotated[HousingService, Depends(service)]


def settings(request: Request) -> Settings:
    return request.app.state.settings


AppSettings = Annotated[Settings, Depends(settings)]


def auth(request: Request, repo: Repo, config: AppSettings) -> AuthService:
    return AuthService(
        repo, request.app.state.tokens, hasher.verify, hasher.hash, request.app.state.dummy_password_hash,
        digest_token, config.access_ttl, config.refresh_ttl,
    )


Auth = Annotated[AuthService, Depends(auth)]


def current_user(
    auth_service: Auth, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> AccountIdentity:
    if credentials is None:
        raise Unauthorized("Önce giriş yapın.")
    return auth_service.access(credentials.credentials)


CurrentUser = Annotated[AccountIdentity, Depends(current_user)]


def source_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def limit_api(request: Request, config: AppSettings):
    request.app.state.runtime.limit("api-ip", source_ip(request), config.api_limit)
