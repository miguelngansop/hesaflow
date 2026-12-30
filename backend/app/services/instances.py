"""Extraction instances and their activity log."""

import logging
import uuid

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session, selectinload

from app.errors import AppError, NotFound
from app.models import (
    ExtractionInstance,
    InstanceActivity,
    InstanceExtraction,
    InstanceField,
    InstanceTableField,
)
from app.schemas.instance import InstanceCreate, InstanceUpdate
from app.services import templates
from app.services.paging import contains
from app.storage import get_storage, path_for

logger = logging.getLogger(__name__)

FIELD_COLUMNS = (
    "name", "type", "required", "default_value", "options",
    "description", "validation_rules", "order_index",
)  # fmt: skip
TABLE_COLUMNS = ("name", "type", "required", "width", "description", "order_index")


def owned(tenant_id: uuid.UUID) -> Select[tuple[ExtractionInstance]]:
    return (
        select(ExtractionInstance)
        .where(ExtractionInstance.tenant_id == tenant_id)
        .options(
            selectinload(ExtractionInstance.fields), selectinload(ExtractionInstance.table_fields)
        )
        .order_by(ExtractionInstance.created_at.desc(), ExtractionInstance.id.desc())
    )


def search(
    tenant_id: uuid.UUID, status: str | None, category: str | None, text: str | None
) -> Select[tuple[ExtractionInstance]]:
    query = owned(tenant_id)
    if status:
        query = query.where(ExtractionInstance.status == status)
    if category:
        query = query.where(ExtractionInstance.category == category)
    if text:
        query = query.where(ExtractionInstance.name.ilike(contains(text), escape="\\"))
    return query


def get(db: Session, tenant_id: uuid.UUID, instance_id: int) -> ExtractionInstance:
    instance = db.scalar(owned(tenant_id).where(ExtractionInstance.id == instance_id))
    if instance is None:
        raise NotFound("Instance introuvable.")
    return instance


def create(
    db: Session, tenant_id: uuid.UUID, actor: str, template_id: int, data: InstanceCreate
) -> ExtractionInstance:
    """Copies the fields of a template the tenant can see."""
    template = templates.get(db, tenant_id, template_id)
    values = data.model_dump()
    values["category"] = values["category"] or template.category
    values["icon_name"] = values["icon_name"] or template.icon_name
    instance = ExtractionInstance(
        tenant_id=tenant_id,
        created_by=actor,
        original_template_id=template.id,
        original_template_name=template.name,
        fields=[
            InstanceField(tenant_id=tenant_id, **{c: getattr(field, c) for c in FIELD_COLUMNS})
            for field in template.fields
        ],
        table_fields=[
            InstanceTableField(tenant_id=tenant_id, **{c: getattr(field, c) for c in TABLE_COLUMNS})
            for field in template.table_fields
        ],
        **values,
    )
    db.add(instance)
    db.flush()
    log(db, instance, actor, "instance_created", f"Instance créée à partir de « {template.name} »")
    db.commit()
    return instance


def update(
    db: Session, tenant_id: uuid.UUID, instance_id: int, actor: str, data: InstanceUpdate
) -> ExtractionInstance:
    instance = get(db, tenant_id, instance_id)
    for name, value in data.model_dump(exclude_unset=True).items():
        if value is not None or name in ("description", "category", "icon_name"):
            setattr(instance, name, value)
    log(db, instance, actor, "instance_updated", "Instance modifiée")
    db.commit()
    return instance


def delete(db: Session, tenant_id: uuid.UUID, instance_id: int) -> None:
    """Deletes the instance, its extractions, its keys, its webhook and its files."""
    instance = get(db, tenant_id, instance_id)
    file_ids = db.scalars(
        select(InstanceExtraction.file_id).where(InstanceExtraction.instance_id == instance.id)
    ).all()
    db.delete(instance)
    db.commit()
    for file_id in file_ids:
        delete_file(tenant_id, file_id)


def delete_file(tenant_id: uuid.UUID, file_id: str) -> None:
    """The row is already gone: a file that stays behind is logged, not reported."""
    try:
        get_storage().delete(path_for(tenant_id, "documents", file_id))
    except AppError as error:
        logger.warning("File %s was not deleted: %s", file_id, type(error).__name__)


def log(
    db: Session,
    instance: ExtractionInstance,
    actor: str | None,
    activity_type: str,
    title: str,
    *,
    extraction_id: int | None = None,
    description: str | None = None,
) -> None:
    """Adds an activity to the current transaction."""
    db.add(
        InstanceActivity(
            tenant_id=instance.tenant_id,
            instance_id=instance.id,
            extraction_id=extraction_id,
            activity_type=activity_type,
            title=title,
            description=description,
            actor=actor,
        )
    )


def activities(tenant_id: uuid.UUID) -> Select[tuple[InstanceActivity]]:
    return (
        select(InstanceActivity)
        .where(InstanceActivity.tenant_id == tenant_id)
        .order_by(InstanceActivity.created_at.desc(), InstanceActivity.id.desc())
    )


def count(db: Session, tenant_id: uuid.UUID) -> int:
    return (
        db.scalar(
            select(func.count(ExtractionInstance.id)).where(
                ExtractionInstance.tenant_id == tenant_id
            )
        )
        or 0
    )
