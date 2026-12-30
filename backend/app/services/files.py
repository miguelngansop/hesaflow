"""Documents as files: temporary uploads of the template editor, and extracted documents."""

import uuid
from pathlib import PurePath

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.pages import detect_type
from app.config import settings
from app.errors import InvalidRequest, NotFound
from app.models import InstanceExtraction
from app.storage import get_storage, path_for


def check(content: bytes) -> str:
    """Returns the MIME type of an acceptable document."""
    if not content:
        raise InvalidRequest("Le fichier est vide.")
    if len(content) > settings.max_file_size:
        raise InvalidRequest(f"Fichier trop volumineux ({settings.max_file_size_mb} Mo maximum).")
    return detect_type(content)


def clean_filename(filename: str | None) -> str:
    return PurePath((filename or "").replace("\\", "/")).name[:255] or "document"


def save_upload(tenant_id: uuid.UUID, content: bytes) -> tuple[uuid.UUID, str]:
    mime_type = check(content)
    file_id = uuid.uuid4()
    get_storage().save(path_for(tenant_id, "uploads", file_id), content, mime_type)
    return file_id, mime_type


def read(db: Session, tenant_id: uuid.UUID, file_id: str) -> bytes:
    """The path starts with the caller's tenant, so another tenant's file cannot be reached."""
    try:
        file_uuid = uuid.UUID(file_id)
    except ValueError as error:
        raise NotFound("Fichier introuvable.") from error
    is_document = db.scalar(
        select(InstanceExtraction.id).where(
            InstanceExtraction.tenant_id == tenant_id,
            InstanceExtraction.file_id == str(file_uuid),
        )
    )
    folder = "documents" if is_document else "uploads"
    return get_storage().read(path_for(tenant_id, folder, file_uuid))
