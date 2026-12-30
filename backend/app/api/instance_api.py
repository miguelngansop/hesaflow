"""Routes shared by the web app and by other systems holding an API key.

Each route names the scope it needs, so there is no default to forget: a test checks
that every route of the API refuses an anonymous call.
"""

from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Form, UploadFile

from app import rate_limit
from app.api import read_upload
from app.auth import Db, InstanceDeleter, InstanceReader, InstanceWriter
from app.config import settings
from app.schemas.instance import (
    ExtractionOut,
    ExtractionPage,
    ExtractionStatus,
    InstanceOut,
    InstanceUploadOut,
    Source,
)
from app.services import extractions, instances
from app.services.paging import PagingParams
from app.worker import start_extraction

router = APIRouter(prefix="/instances/{instance_id}", tags=["instance API"])


@router.get("", response_model=InstanceOut)
def get_instance(instance_id: int, caller: InstanceReader, db: Db):
    return instances.get(db, caller.tenant_id, instance_id)


@router.get("/extractions", response_model=ExtractionPage)
def list_extractions(
    instance_id: int,
    caller: InstanceReader,
    db: Db,
    paging: PagingParams,
    status: ExtractionStatus | None = None,
):
    instances.get(db, caller.tenant_id, instance_id)
    query = extractions.of_instance(caller.tenant_id, instance_id, status)
    return paging.run(db, query, "extractions")


@router.get("/extractions/{extraction_id}/status", response_model=ExtractionOut)
def get_extraction(instance_id: int, extraction_id: int, caller: InstanceReader, db: Db):
    return extractions.get(db, caller.tenant_id, extraction_id, instance_id)


@router.delete("/extractions/{extraction_id}", status_code=204)
def delete_extraction(
    instance_id: int, extraction_id: int, caller: InstanceDeleter, db: Db
) -> None:
    extractions.delete(db, caller.tenant_id, instance_id, extraction_id, caller.actor)


@router.post("/upload", response_model=InstanceUploadOut, status_code=202)
def upload_document(
    instance_id: int,
    file: UploadFile,
    caller: InstanceWriter,
    db: Db,
    background: BackgroundTasks,
    source: Annotated[Source, Form()] = "manual",
):
    """Accepts a document and answers at once. A worker reads it."""
    rate_limit.check("upload", caller.id, 60)
    instance = instances.get(db, caller.tenant_id, instance_id)
    if caller.is_api_key:
        source = "api"
    extraction = extractions.receive(
        db, instance, caller.actor, read_upload(file), file.filename, source
    )
    response = {
        "file_id": extraction.file_id,
        "filename": extraction.filename,
        "instance_id": instance_id,
        "extraction_id": extraction.id,
        "status": extraction.status,
        "message": "Document reçu, lecture en cours.",
    }
    db.commit()
    if settings.run_tasks_inline:
        # No worker: read it in this process, once the response has left.
        background.add_task(start_extraction, caller.tenant_id, response["extraction_id"])
    else:
        start_extraction(caller.tenant_id, response["extraction_id"])
    return response
