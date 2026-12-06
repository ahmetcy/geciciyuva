from dataclasses import dataclass
from time import time
from typing import Callable, Protocol
from uuid import uuid4

from ..domain.entities import AccountIdentity, Household, RefreshSession, Role, UserAccount
from .ports import Repository
from .services import Conflict


class Unauthorized(Exception):
    pass


class Forbidden(Exception):
    pass


class Tokens(Protocol):
    def issue(self, user_id: str, session_id: str, kind: str, expires_at: int) -> str: ...
    def read(self, token: str, kind: str) -> tuple[str, str] | None: ...


def require_account(user: AccountIdentity, role: Role, actor_id: str | None = None) -> None:
    if user.role != role or (actor_id is not None and user.actor_id != actor_id):
        raise Forbidden("Bu işlem için yetkiniz yok.")


@dataclass(frozen=True)
class Login:
    user: AccountIdentity
    access_token: str
    refresh_token: str
    refresh_remaining: int


class AuthService:
    def __init__(
        self, repository: Repository, tokens: Tokens, verify_password: Callable[[str, str], bool],
        hash_password: Callable[[str], str], dummy_hash: str, digest: Callable[[str], str],
        access_ttl: int, refresh_ttl: int,
    ):
        self.repo = repository
        self.tokens = tokens
        self.verify_password = verify_password
        self.hash_password = hash_password
        self.dummy_hash = dummy_hash
        self.digest = digest
        self.access_ttl = access_ttl
        self.refresh_ttl = refresh_ttl

    def _access(self, user: AccountIdentity, session_id: str, expires_at: int, now: int) -> str:
        return self.tokens.issue(user.id, session_id, "access", min(expires_at, now + self.access_ttl))

    def login(self, username: str, password: str) -> Login:
        user = self.repo.account_by_username(username)
        verified = self.verify_password(password, user.password_hash if user else self.dummy_hash)
        if not user or not verified:
            raise Unauthorized("Kullanıcı adı veya parola hatalı.")
        return self._start_session(user.identity)

    def register_household(self, username: str, password: str, household: Household) -> Login:
        password_hash = self.hash_password(password)
        self.repo.lock_writes()
        if self.repo.username_exists(username):
            raise Conflict("Bu kullanıcı adı kullanılıyor.")
        account = UserAccount(household.id, username, "household", household.id, password_hash)
        self.repo.save_household(household)
        self.repo.create_account(account)
        self.repo.invalidate_recommendations()
        return self._start_session(account.identity)

    def _start_session(self, user: AccountIdentity) -> Login:
        now = int(time())
        session_id = str(uuid4())
        expires_at = now + self.refresh_ttl
        refresh = self.tokens.issue(user.id, session_id, "refresh", expires_at)
        self.repo.delete_expired_sessions(user.id, now)
        self.repo.save_session(RefreshSession(session_id, user.id, self.digest(refresh), expires_at))
        return Login(user, self._access(user, session_id, expires_at, now), refresh, self.refresh_ttl)

    def _session(self, token: str, kind: str) -> tuple[AccountIdentity, RefreshSession, int]:
        identity = self.tokens.read(token, kind)
        now = int(time())
        if identity:
            user_id, session_id = identity
            session = self.repo.get_session(session_id)
            if session and session.user_id == user_id and session.expires_at > now:
                user = self.repo.get_account(user_id)
                if user:
                    return user, session, now
        raise Unauthorized("Oturum geçersiz veya süresi doldu.")

    def refresh(self, token: str) -> Login:
        user, session, now = self._session(token, "refresh")
        refresh = self.tokens.issue(user.id, session.id, "refresh", session.expires_at)
        if not self.repo.rotate_session(session.id, self.digest(token), self.digest(refresh), now):
            raise Unauthorized("Yenileme token'ı geçersiz veya kullanılmış.")
        access = self._access(user, session.id, session.expires_at, now)
        return Login(user, access, refresh, session.expires_at - now)

    def access(self, token: str) -> AccountIdentity:
        user, _, _ = self._session(token, "access")
        return user

    def logout(self, token: str):
        identity = self.tokens.read(token, "refresh")
        if identity:
            self.repo.delete_session(identity[1], self.digest(token))
