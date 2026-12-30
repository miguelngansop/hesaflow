"""Templates and their categories.

A tenant sees its own templates plus the system ones, and can only change its own.
"""

import uuid
from collections.abc import Sequence

from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.ai.schemas import FieldSpec, FieldSuggestions, SuggestedField, TemplateSpec
from app.config import SYSTEM_TENANT_ID
from app.errors import Conflict, Forbidden, NotFound
from app.models import DocumentTemplate, TemplateCategory, TemplateField, TemplateTableField
from app.schemas.template import (
    CategoryIn,
    FieldIn,
    TableFieldIn,
    TemplateCreate,
    TemplateUpdate,
)
from app.services.paging import contains


def visible(tenant_id: uuid.UUID):
    return (
        select(DocumentTemplate)
        .where(DocumentTemplate.tenant_id.in_([tenant_id, SYSTEM_TENANT_ID]))
        .options(selectinload(DocumentTemplate.fields), selectinload(DocumentTemplate.table_fields))
        .order_by(DocumentTemplate.updated_at.desc(), DocumentTemplate.id.desc())
    )


def search(tenant_id: uuid.UUID, category: str | None, status: str | None, text: str | None):
    query = visible(tenant_id)
    if category:
        query = query.join(DocumentTemplate.category_obj).where(TemplateCategory.name == category)
    if status:
        query = query.where(DocumentTemplate.status == status)
    if text:
        query = query.where(DocumentTemplate.name.ilike(contains(text), escape="\\"))
    return query


def get(db: Session, tenant_id: uuid.UUID, template_id: int) -> DocumentTemplate:
    template = db.scalar(visible(tenant_id).where(DocumentTemplate.id == template_id))
    if template is None:
        raise NotFound("Modèle introuvable.")
    return template


def get_editable(db: Session, tenant_id: uuid.UUID, template_id: int) -> DocumentTemplate:
    template = get(db, tenant_id, template_id)
    if template.tenant_id != tenant_id:
        raise Forbidden("Ce modèle est fourni par Hesaflow : il ne peut pas être modifié.")
    return template


def create(db: Session, tenant_id: uuid.UUID, actor: str, data: TemplateCreate) -> DocumentTemplate:
    template = DocumentTemplate(
        tenant_id=tenant_id,
        created_by=actor,
        category_obj=_get_or_create_category(db, tenant_id, actor, data.category),
        fields=_fields(tenant_id, data.fields),
        table_fields=_columns(tenant_id, data.table_fields),
        **data.model_dump(exclude={"category", "fields", "table_fields"}),
    )
    db.add(template)
    _commit(db)
    return template


def update(
    db: Session, tenant_id: uuid.UUID, template_id: int, actor: str, data: TemplateUpdate
) -> DocumentTemplate:
    template = get_editable(db, tenant_id, template_id)
    changes = data.model_dump(exclude_unset=True, exclude={"category", "fields", "table_fields"})
    for name, value in changes.items():
        # Only the description and the icon can be emptied.
        if value is not None or name in ("description", "icon_name"):
            setattr(template, name, value)
    if data.category:
        template.category_obj = _get_or_create_category(db, tenant_id, actor, data.category)
    if data.fields is not None:
        template.fields = _fields(tenant_id, data.fields)
    if data.table_fields is not None:
        template.table_fields = _columns(tenant_id, data.table_fields)
    _commit(db)
    return template


def delete(db: Session, tenant_id: uuid.UUID, template_id: int) -> None:
    db.delete(get_editable(db, tenant_id, template_id))
    db.commit()


def add_suggestions(db: Session, template: DocumentTemplate, suggestions: FieldSuggestions) -> None:
    """Appends the suggested fields. The reader has already removed the known ones."""

    def common(field: SuggestedField, position: int) -> dict:
        return {
            "tenant_id": template.tenant_id,
            "name": field.name[:255],
            "type": field.type,
            "description": field.description,
            "order_index": position,
        }

    offset = len(template.fields)
    template.fields += [
        TemplateField(**common(field, offset + i)) for i, field in enumerate(suggestions.fields)
    ]
    offset = len(template.table_fields)
    template.table_fields += [
        TemplateTableField(**common(field, offset + i))
        for i, field in enumerate(suggestions.table_columns)
    ]
    db.commit()


def to_spec(name: str, fields: Sequence, columns: Sequence) -> TemplateSpec:
    """The AI layer's view of a template or of an instance."""

    def specs(items: Sequence) -> list[FieldSpec]:
        return [FieldSpec(i.name, i.type, i.required, i.description) for i in items]

    return TemplateSpec(name, specs(fields), specs(columns))


# --- Categories ---------------------------------------------------------------------------


def list_categories(db: Session, tenant_id: uuid.UUID, text: str = "") -> list[TemplateCategory]:
    query = select(TemplateCategory).where(
        or_(
            TemplateCategory.is_system.is_(True) & (TemplateCategory.tenant_id == SYSTEM_TENANT_ID),
            TemplateCategory.tenant_id == tenant_id,
        ),
        TemplateCategory.active.is_(True),
    )
    if text:
        query = query.where(TemplateCategory.name.ilike(contains(text), escape="\\"))
    return list(db.scalars(query.order_by(TemplateCategory.order_index, TemplateCategory.name)))


def create_category(
    db: Session, tenant_id: uuid.UUID, actor: str, data: CategoryIn
) -> TemplateCategory:
    if _find_category(db, tenant_id, data.name):
        raise Conflict("Une catégorie porte déjà ce nom.")
    category = TemplateCategory(
        tenant_id=tenant_id, created_by=actor, order_index=100, **data.model_dump()
    )
    db.add(category)
    db.commit()
    return category


def _find_category(db: Session, tenant_id: uuid.UUID, name: str) -> TemplateCategory | None:
    return db.scalar(
        select(TemplateCategory)
        .where(
            TemplateCategory.tenant_id.in_([tenant_id, SYSTEM_TENANT_ID]),
            func.lower(TemplateCategory.name) == name.strip().lower(),
        )
        .limit(1)
    )


def _get_or_create_category(
    db: Session, tenant_id: uuid.UUID, actor: str, name: str
) -> TemplateCategory:
    return _find_category(db, tenant_id, name) or TemplateCategory(
        tenant_id=tenant_id, name=name.strip(), created_by=actor, order_index=100
    )


# --- Helpers ------------------------------------------------------------------------------


def _fields(tenant_id: uuid.UUID, fields: list[FieldIn]) -> list[TemplateField]:
    return [
        TemplateField(tenant_id=tenant_id, order_index=i, **field.model_dump())
        for i, field in enumerate(fields)
    ]


def _columns(tenant_id: uuid.UUID, columns: list[TableFieldIn]) -> list[TemplateTableField]:
    return [
        TemplateTableField(tenant_id=tenant_id, order_index=i, **column.model_dump())
        for i, column in enumerate(columns)
    ]


def _commit(db: Session) -> None:
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise Conflict("Un modèle porte déjà ce nom.") from error
