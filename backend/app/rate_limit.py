"""Fixed-window rate limit, counted in Redis so that every API process shares it."""

import logging
import time
from functools import lru_cache

import redis

from app.config import settings
from app.errors import TooManyRequests

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def _client() -> redis.Redis:
    return redis.from_url(settings.redis_url, socket_timeout=1, socket_connect_timeout=1)


def check(bucket: str, caller: str, limit: int, window_seconds: int = 60) -> None:
    """Raises when `caller` goes past `limit` requests in the current window.

    Lets the request through when Redis is down: this guards against abuse, it is not a
    security barrier, and a cache outage must not take the service down with it.
    """
    if not settings.rate_limit_enabled:
        return
    key = f"ratelimit:{bucket}:{caller}:{int(time.time()) // window_seconds}"
    try:
        with _client().pipeline() as pipeline:
            count, _ = pipeline.incr(key).expire(key, window_seconds).execute()
    except redis.RedisError as error:
        logger.warning("Rate limit skipped, Redis is unavailable: %s", type(error).__name__)
        return
    if count > limit:
        raise TooManyRequests("Trop de requêtes. Réessayez dans un instant.")
