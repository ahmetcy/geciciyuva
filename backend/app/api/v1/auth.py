from uuid import uuid4

from fastapi import APIRouter, Request, Response

from ...application.auth import Forbidden, Login, Unauthorized
from ...domain.entities import Household
from ..dependencies import AppSettings, Auth, CurrentUser, source_ip
from .schemas import AccountResponse, LoginInput, RegisterHouseholdInput, SessionResponse

router = APIRouter(prefix="/auth", tags=["Kimlik Doğrulama"])
COOKIE = "geciciyuva_refresh"
COOKIE_PATH = "/api/v1/auth"


def verify_origin(request: Request, config: AppSettings):
    origin = request.headers.get("origin")
    if origin and origin not in (*config.cors_origins, str(request.base_url).rstrip("/")):
        raise Forbidden("Bu adresten oturum işlemi yapılamaz.")


def send_session(response: Response, config: AppSettings, login: Login) -> SessionResponse:
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(
        COOKIE, login.refresh_token, max_age=login.refresh_remaining, path=COOKIE_PATH,
        httponly=True, samesite="strict", secure=config.secure_cookie,
    )
    user = login.user
    return SessionResponse(access_token=login.access_token, user=AccountResponse(
        username=user.username, role=user.role, actor_id=user.actor_id,
    ))


@router.post("/login", response_model=SessionResponse)
def login(data: LoginInput, request: Request, response: Response, config: AppSettings, auth: Auth):
    verify_origin(request, config)
    username = data.username.casefold()
    limiter = request.app.state.runtime
    limiter.limit("login-ip", source_ip(request), config.login_limit)
    limiter.limit("login-account", username, config.login_limit)
    return send_session(response, config, auth.login(username, data.password.get_secret_value()))


@router.post("/register", response_model=SessionResponse, status_code=201)
def register(data: RegisterHouseholdInput, request: Request, response: Response, config: AppSettings, auth: Auth):
    verify_origin(request, config)
    username = data.username.casefold()
    limiter = request.app.state.runtime
    limiter.limit("register-ip", source_ip(request), config.register_limit)
    limiter.limit("register-account", username, config.register_limit)
    profile = Household(str(uuid4()), **data.model_dump(exclude={"username", "password"}))
    created = auth.register_household(username, data.password.get_secret_value(), profile)
    return send_session(response, config, created)


@router.post("/refresh", response_model=SessionResponse)
def refresh(request: Request, response: Response, config: AppSettings, auth: Auth):
    verify_origin(request, config)
    request.app.state.runtime.limit("refresh-ip", source_ip(request), config.refresh_limit)
    token = request.cookies.get(COOKIE)
    if not token:
        raise Unauthorized("Yenilenecek bir oturum yok.")
    identities = request.app.state.tokens.read(token, "refresh")
    if identities:
        request.app.state.runtime.limit("refresh-account", identities[0], config.refresh_limit)
    return send_session(response, config, auth.refresh(token))


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, config: AppSettings, auth: Auth):
    verify_origin(request, config)
    if token := request.cookies.get(COOKIE):
        auth.logout(token)
    response.delete_cookie(COOKIE, path=COOKIE_PATH, secure=config.secure_cookie, httponly=True, samesite="strict")


@router.get("/me", response_model=AccountResponse)
def me(user: CurrentUser):
    return AccountResponse(username=user.username, role=user.role, actor_id=user.actor_id)
