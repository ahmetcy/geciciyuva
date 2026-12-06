import json
from dataclasses import asdict
from datetime import date
from hashlib import sha256
from threading import Lock
from time import time

from redis import Redis, RedisError

from ..domain.entities import Listing, Recommendation
from ..settings import Settings


class RateLimitExceeded(Exception):
    def __init__(self, retry_after: int):
        self.retry_after = retry_after


class RateLimitUnavailable(Exception):
    pass


RATE_SCRIPT = """
local hits = redis.call('INCR', KEYS[1])
if hits == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return {hits, redis.call('PTTL', KEYS[1])}
"""


class Runtime:
    def __init__(self, settings: Settings):
        self.namespace = settings.redis_namespace
        self.cache_ttl = settings.cache_ttl
        self.redis = (
            Redis.from_url(settings.redis_url, socket_connect_timeout=1, socket_timeout=1)
            if settings.redis_url else None
        )
        self._lock = Lock()
        self._local_counts: dict[str, int] = {}
        self._local_window = -1

    def close(self):
        if self.redis is not None:
            self.redis.close()

    def limit(self, scope: str, identity: str, maximum: int):
        key = f"{self.namespace}:rate:{scope}:{sha256(identity.encode()).hexdigest()}"
        if self.redis is not None:
            try:
                hits, remaining_ms = self.redis.eval(RATE_SCRIPT, 1, key, 60_000)
            except RedisError as error:
                raise RateLimitUnavailable() from error
            retry_after = max(1, (remaining_ms + 999) // 1000)
        else:
            now = int(time())
            window = now // 60
            with self._lock:
                if window != self._local_window:
                    self._local_window = window
                    self._local_counts.clear()
                hits = self._local_counts.get(key, 0) + 1
                self._local_counts[key] = hits
            retry_after = 60 - now % 60
        if hits > maximum:
            raise RateLimitExceeded(retry_after)

    def get(self, key: str) -> list[Recommendation] | None:
        if self.redis is None:
            return None
        try:
            value = self.redis.get(f"{self.namespace}:recommendations:{key}")
            if value is not None:
                result = []
                for item in json.loads(value):
                    listing = item["listing"]
                    listing["available_from"] = date.fromisoformat(listing["available_from"])
                    result.append(Recommendation(Listing(**listing), item["score"], item["reasons"]))
                return result
        except (RedisError, ValueError, TypeError, KeyError):
            return None
        return None

    def set(self, key: str, value: list[Recommendation]) -> None:
        if self.redis is None:
            return
        try:
            self.redis.setex(
                f"{self.namespace}:recommendations:{key}",
                self.cache_ttl,
                json.dumps([asdict(item) for item in value], default=date.isoformat),
            )
        except RedisError:
            return
