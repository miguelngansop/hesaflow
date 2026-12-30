"""Private file storage: Supabase Storage, or a local folder for development.

Paths are built here from ids only, never from a file name, and always start with the
tenant. Files have no public address: they are read through the API, which checks the caller.
"""

import uuid
from functools import lru_cache
from pathlib import Path
from typing import Literal, Protocol

import httpx

from app.config import settings
from app.errors import NotFound, ServiceUnavailable

UNAVAILABLE = "Le stockage de fichiers est momentanément indisponible."
MISSING = "Fichier introuvable."


def path_for(
    tenant_id: uuid.UUID, folder: Literal["documents", "uploads"], file_id: uuid.UUID | str
) -> str:
    return f"{tenant_id}/{folder}/{uuid.UUID(str(file_id))}"


class Storage(Protocol):
    def save(self, path: str, content: bytes, mime_type: str) -> None: ...
    def read(self, path: str) -> bytes: ...
    def delete(self, path: str) -> None: ...


class SupabaseStorage:
    def __init__(self, url: str, service_role_key: str, bucket: str) -> None:
        self._client = httpx.Client(
            base_url=f"{url}/storage/v1/object/{bucket}/",
            headers={"Authorization": f"Bearer {service_role_key}", "apikey": service_role_key},
            timeout=30,
        )

    def save(self, path: str, content: bytes, mime_type: str) -> None:
        self._send("POST", path, content=content, headers={"Content-Type": mime_type})

    def read(self, path: str) -> bytes:
        return self._send("GET", path).content

    def delete(self, path: str) -> None:
        self._send("DELETE", path)

    def _send(self, method: str, path: str, **options) -> httpx.Response:
        try:
            response = self._client.request(method, path, **options)
        except httpx.HTTPError as error:
            raise ServiceUnavailable(UNAVAILABLE) from error
        # Supabase answers 400 with a "not_found" body for a missing object.
        if response.status_code == 404 or (
            response.status_code == 400 and "not_found" in response.text
        ):
            raise NotFound(MISSING)
        if response.is_error:
            raise ServiceUnavailable(UNAVAILABLE)
        return response


class LocalStorage:
    def __init__(self, root: Path) -> None:
        self._root = root

    def save(self, path: str, content: bytes, mime_type: str) -> None:
        target = self._root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)

    def read(self, path: str) -> bytes:
        try:
            return (self._root / path).read_bytes()
        except FileNotFoundError as error:
            raise NotFound(MISSING) from error

    def delete(self, path: str) -> None:
        (self._root / path).unlink(missing_ok=True)


@lru_cache(maxsize=1)
def get_storage() -> Storage:
    if settings.storage_backend == "local":
        return LocalStorage(settings.local_storage_dir)
    return SupabaseStorage(
        settings.supabase_url, settings.supabase_service_role_key, settings.supabase_bucket
    )
