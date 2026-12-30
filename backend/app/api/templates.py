from typing import Annotated

from fastapi import APIRouter, Depends, Query, UploadFile

from app.ai.reader import read_document, suggest_fields
from app.api import limit_member, read_upload
from app.auth import Db, Member
from app.schemas import Status
from app.schemas.template import (
    CategoryIn,
    CategoryList,
    CategoryOut,
    SuggestionOut,
    SuggestionRequest,
    TemplateCreate,
    TemplateOut,
    TemplatePage,
    TemplateReading,
    TemplateUpdate,
)
from app.services import files, templates
from app.services.paging import PagingParams

router = APIRouter(prefix="/templates", tags=["templates"])
AI_LIMIT = Depends(limit_member("ai", 20))


@router.get("", response_model=TemplatePage)
def list_templates(
    caller: Member,
    db: Db,
    paging: PagingParams,
    category: str | None = None,
    status: Status | None = None,
    search: Annotated[str | None, Query(max_length=200)] = None,
):
    query = templates.search(caller.tenant_id, category, status, search)
    return paging.run(db, query, "templates")


@router.post("", response_model=TemplateOut, status_code=201)
def create_template(data: TemplateCreate, caller: Member, db: Db):
    return templates.create(db, caller.tenant_id, caller.actor, data)


# Fixed paths come before `/{template_id}`, or "categories" would be taken for an id.


@router.get("/categories/search", response_model=CategoryList)
def search_categories(caller: Member, db: Db, q: Annotated[str, Query(max_length=100)] = ""):
    found = templates.list_categories(db, caller.tenant_id, q.strip())
    return {"categories": found, "total": len(found)}


@router.post("/categories", response_model=CategoryOut, status_code=201)
def create_category(data: CategoryIn, caller: Member, db: Db):
    return templates.create_category(db, caller.tenant_id, caller.actor, data)


@router.get("/{template_id}", response_model=TemplateOut)
def get_template(template_id: int, caller: Member, db: Db):
    return templates.get(db, caller.tenant_id, template_id)


@router.put("/{template_id}", response_model=TemplateOut)
def update_template(template_id: int, data: TemplateUpdate, caller: Member, db: Db):
    return templates.update(db, caller.tenant_id, template_id, caller.actor, data)


@router.delete("/{template_id}", status_code=204)
def delete_template(template_id: int, caller: Member, db: Db) -> None:
    templates.delete(db, caller.tenant_id, template_id)


@router.post("/{template_id}/extract", response_model=TemplateReading, dependencies=[AI_LIMIT])
def try_template(template_id: int, file: UploadFile, caller: Member, db: Db):
    """Reads a document with the template, to check it. Nothing is stored."""
    template = templates.get(db, caller.tenant_id, template_id)
    spec = templates.to_spec(template.name, template.fields, template.table_fields)
    content = read_upload(file)
    files.check(content)
    # Gives the database connection back while the model works.
    db.commit()
    result = read_document(content, spec)
    return {
        "template_id": template_id,
        "template_name": spec.name,
        "filename": files.clean_filename(file.filename),
        "status": result.status,
        "message": "Lecture terminée.",
        "extracted_data": result.extracted_data,
        "table_data": result.table_data,
        "confidence_scores": result.confidence_scores,
        "field_locations": result.field_locations,
        "table_row_locations": result.table_row_locations,
        "pages": result.pages,
    }


@router.post(
    "/{template_id}/suggest-fields-from-upload",
    response_model=SuggestionOut,
    dependencies=[AI_LIMIT],
)
def suggest(template_id: int, data: SuggestionRequest, caller: Member, db: Db):
    """Asks the model for fields worth reading, and adds them to the template."""
    template = templates.get_editable(db, caller.tenant_id, template_id)
    spec = templates.to_spec(template.name, template.fields, template.table_fields)
    content = files.read(db, caller.tenant_id, data.file_id)
    db.commit()
    suggestions = suggest_fields(content, spec, data.prompt)
    template = templates.get_editable(db, caller.tenant_id, template_id)
    templates.add_suggestions(db, template, suggestions)
    return {
        "suggested_fields": suggestions.fields,
        "suggested_table_fields": suggestions.table_columns,
        "confidence": suggestions.confidence,
        "reasoning": suggestions.reasoning,
        "fields_count": len(suggestions.fields),
        "table_fields_count": len(suggestions.table_columns),
    }
