from hashlib import sha256
from time import time
from uuid import uuid4

import jwt
from argon2 import Type
from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher

ISSUER = "geciciyuva"
AUDIENCE = "geciciyuva-api"
ALGORITHM = "HS256"
hasher = PasswordHash((Argon2Hasher(type=Type.ID),))


class TokenCodec:
    def __init__(self, key: str):
        self.key = key

    def issue(self, user_id: str, session_id: str, kind: str, expires_at: int) -> str:
        return jwt.encode(
            {
                "iss": ISSUER, "aud": AUDIENCE, "sub": user_id, "sid": session_id,
                "kind": kind, "jti": uuid4().hex, "iat": int(time()), "exp": expires_at,
            },
            self.key, algorithm=ALGORITHM,
        )

    def read(self, token: str, kind: str) -> tuple[str, str] | None:
        try:
            claims = jwt.decode(
                token, self.key, algorithms=[ALGORITHM], issuer=ISSUER, audience=AUDIENCE,
                options={"require": ["sub", "sid", "exp", "iat", "jti", "kind"]},
            )
        except jwt.InvalidTokenError:
            return None
        if claims["kind"] != kind or not isinstance(claims["sid"], str):
            return None
        return claims["sub"], claims["sid"]


def digest_token(token: str) -> str:
    return sha256(token.encode()).hexdigest()
