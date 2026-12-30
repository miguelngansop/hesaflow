"""Life of a document: received, read, corrected, deleted."""

import logging
import time
import uuid

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.ai.reader import read_document
from app.errors import InvalidRequest, NotFound
from app.models import ExtractionInstance, InstanceExtraction
from app.models.mixins import utcnow
from app.schemas.instance import ExtractionUpdate
from app.services import files, instances, templates
from app.storage import get_storage, path_for

logger = logging.getLogger(__name__)


def owned(tenant_id: uuid.UUID) -> Select[tuple[InstanceExtraction]]:
    return (
        select(InstanceExtraction)
        .where(InstanceExtraction.tenant_id == tenant_id)
        .order_by(InstanceExtraction.created_at.desc(), InstanceExtraction.id.desc())
    )


def of_instance(
    tenant_id: uuid.UUID, instance_id: int, status: str | None = None
) -> Select[tuple[InstanceExtraction]]:
    query = owned(tenant_id).where(InstanceExtraction.instance_id == instance_id)
    return query.where(InstanceExtraction.status == status) if status else query


def get(
    db: Session, tenant_id: uuid.UUID, extraction_id: int, instance_id: int | None = None
) -> InstanceExtraction:
    query = owned(tenant_id).where(InstanceExtraction.id == extraction_id)
    if instance_id is not None:
        query = query.where(InstanceExtraction.instance_id == instance_id)
    extraction = db.scalar(query)
    if extraction is None:
        raise NotFound("Extraction introuvable.")
    return extraction


def receive(
    db: Session,
    instance: ExtractionInstance,
    actor: str,
    content: bytes,
    filename: str | None,
    source: str,
) -> InstanceExtraction:
    """Stores a document and creates its extraction, ready to be queued."""
    mime_type = files.check(content)
    if instance.status == "inactive":
        raise InvalidRequest("Cette instance est désactivée.")
    if not instance.fields and not instance.table_fields:
        raise InvalidRequest("Cette instance ne contient aucun champ à lire.")
    file_id = uuid.uuid4()
    get_storage().save(path_for(instance.tenant_id, "documents", file_id), content, mime_type)
    extraction = InstanceExtraction(
        tenant_id=instance.tenant_id,
        instance_id=instance.id,
        file_id=str(file_id),
        filename=files.clean_filename(filename),
        file_size=len(content),
        file_type=mime_type,
        source=source,
        status="processing",
    )
    db.add(extraction)
    db.flush()
    instances.log(
        db,
        instance,
        actor,
        "document_uploaded",
        f"Document reçu : {extraction.filename}",
        extraction_id=extraction.id,
    )
    db.commit()
    return extraction


def process(db: Session, extraction: InstanceExtraction) -> InstanceExtraction | None:
    """Reads the document. Returns None when it was deleted or cancelled meanwhile."""
    extraction_id, tenant_id = extraction.id, extraction.tenant_id
    instance = instances.get(db, tenant_id, extraction.instance_id)
    spec = templates.to_spec(instance.name, instance.fields, instance.table_fields)
    path = path_for(tenant_id, "documents", extraction.file_id)
    extraction.started_at = utcnow()
    # Ends the transaction: no database connection is held while the model works.
    db.commit()

    started = time.monotonic()
    result = read_document(get_storage().read(path), spec)
    elapsed = round(time.monotonic() - started, 2)

    current = db.scalar(
        owned(tenant_id)
        .where(InstanceExtraction.id == extraction_id, InstanceExtraction.status == "processing")
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if current is None:
        logger.info("Extraction %s was deleted or cancelled, result dropped", extraction_id)
        db.rollback()
        return None

    current.status = result.status
    current.extracted_data = {**result.extracted_data, "table_data": result.table_data}
    current.confidence_scores = result.confidence_scores
    current.extraction_metadata = {
        "pages": result.pages,
        "pages_read": result.pages_read,
        "confidence_score": result.average_confidence,
        "field_locations": result.field_locations,
        "table_row_locations": result.table_row_locations,
        "missing_fields": result.missing_fields,
        "provider": result.provider,
        "model": result.model,
    }
    current.page_count = result.pages
    current.processing_seconds = elapsed
    current.completed_at = utcnow()
    missing = ", ".join(result.missing_fields)
    instances.log(
        db,
        instance,
        None,
        "extraction_completed",
        f"Lecture terminée : {current.filename}",
        extraction_id=current.id,
        description=f"À vérifier, champs obligatoires absents : {missing}" if missing else None,
    )
    db.commit()
    return current


def fail(db: Session, tenant_id: uuid.UUID, extraction_id: int, reason: str) -> None:
    db.rollback()
    extraction = get(db, tenant_id, extraction_id)
    if extraction.status != "processing":
        return
    extraction.status = "error"
    extraction.completed_at = utcnow()
    extraction.extraction_metadata = {"error": reason}
    instances.log(
        db,
        instances.get(db, tenant_id, extraction.instance_id),
        None,
        "extraction_failed",
        f"Lecture impossible : {extraction.filename}",
        extraction_id=extraction.id,
        description=reason,
    )
    db.commit()


def correct(
    db: Session, tenant_id: uuid.UUID, extraction_id: int, actor: str, data: ExtractionUpdate
) -> InstanceExtraction:
    """Saves what a person changed or approved."""
    extraction = get(db, tenant_id, extraction_id)
    changes = data.model_dump(exclude_unset=True, exclude_none=True)
    if extraction.status == "processing" and changes.get("status") != "cancelled":
        raise InvalidRequest("La lecture de ce document n'est pas terminée.")
    for name, value in changes.items():
        setattr(extraction, name, value)
    instances.log(
        db,
        instances.get(db, tenant_id, extraction.instance_id),
        actor,
        "extraction_updated",
        f"Données vérifiées : {extraction.filename}",
        extraction_id=extraction.id,
    )
    db.commit()
    return extraction


def delete(
    db: Session, tenant_id: uuid.UUID, instance_id: int, extraction_id: int, actor: str
) -> None:
    extraction = get(db, tenant_id, extraction_id, instance_id)
    file_id, filename = extraction.file_id, extraction.filename
    instance = instances.get(db, tenant_id, instance_id)
    db.delete(extraction)
    instances.log(db, instance, actor, "extraction_deleted", f"Document supprimé : {filename}")
    db.commit()
    instances.delete_file(tenant_id, file_id)


def count(db: Session, tenant_id: uuid.UUID) -> int:
    return (
        db.scalar(
            select(func.count(InstanceExtraction.id)).where(
                InstanceExtraction.tenant_id == tenant_id
            )
        )
        or 0
    )
