"""HTTP layer: reads the request, calls a service, shapes the response."""

from collections.abc import Callable

from fastapi import Request, UploadFile

from app import rate_limit
from app.auth import Member
from app.config import settings


def read_upload(file: UploadFile) -> bytes:
    """Reads one byte past the limit at most: enough to refuse the file, never all of it."""
    return file.file.read(settings.max_file_size + 1)


def limit_member(bucket: str, per_minute: int) -> Callable[[Member], None]:
    """Dependency: a budget per user, for the routes that cost money."""

    def dependency(caller: Member) -> None:
        rate_limit.check(bucket, caller.id, per_minute)

    return dependency


def limit_address(bucket: str, per_minute: int) -> Callable[[Request], None]:
    """Dependency: a budget per IP address, for the routes open to everyone."""

    def dependency(request: Request) -> None:
        rate_limit.check(bucket, request.client.host if request.client else "?", per_minute)

    return dependency
