from datetime import datetime
from typing import Any, Literal, Self

from pydantic import BaseModel, Field, model_validator

from app.schemas import FromModel, Name, PageInfo, Status

FieldType = Literal[
    "text", "number", "date", "currency", "email", "phone", "select", "checkbox", "textarea"
]


class FieldIn(BaseModel):
    name: Name
    type: FieldType
    required: bool = False
    default_value: str | None = Field(None, max_length=500)
    options: list[str] | None = None
    description: str | None = Field(None, max_length=2000)
    validation_rules: dict[str, Any] | None = None


class TableFieldIn(BaseModel):
    name: Name
    type: FieldType
    required: bool = False
    width: int = Field(100, ge=20, le=2000)
    description: str | None = Field(None, max_length=2000)


class _UniqueNames(BaseModel):
    """Extracted values are stored by field name, so two fields cannot share one."""

    @model_validator(mode="after")
    def _check(self) -> Self:
        for fields in (getattr(self, "fields", None), getattr(self, "table_fields", None)):
            names = [field.name.casefold() for field in fields or []]
            if len(names) != len(set(names)):
                raise ValueError("Deux champs portent le même nom.")
        return self


class TemplateCreate(_UniqueNames):
    name: Name
    description: str | None = Field(None, max_length=2000)
    category: str = Field(min_length=1, max_length=100)
    icon_name: str | None = Field(None, max_length=100)
    status: Status = "active"
    tags: list[str] = Field(default_factory=list, max_length=20)
    fields: list[FieldIn] = Field(default_factory=list, max_length=100)
    table_fields: list[TableFieldIn] = Field(default_factory=list, max_length=50)


class TemplateUpdate(_UniqueNames):
    """Only what is sent changes. A list of fields replaces the previous one."""

    name: Name | None = None
    description: str | None = Field(None, max_length=2000)
    category: str | None = Field(None, min_length=1, max_length=100)
    icon_name: str | None = Field(None, max_length=100)
    status: Status | None = None
    tags: list[str] | None = Field(None, max_length=20)
    fields: list[FieldIn] | None = Field(None, max_length=100)
    table_fields: list[TableFieldIn] | None = Field(None, max_length=50)


class FieldOut(FromModel):
    id: int
    name: str
    type: str
    required: bool
    default_value: str | None
    options: list[str] | None
    description: str | None
    validation_rules: dict[str, Any] | None
    order_index: int


class TableFieldOut(FromModel):
    id: int
    name: str
    type: str
    required: bool
    width: int
    description: str | None
    order_index: int


class TemplateOut(FromModel):
    id: int
    name: str
    description: str | None
    category: str
    icon_name: str | None
    status: Status
    tags: list[str]
    # Shared by every workspace, and read-only.
    is_system: bool
    created_by: str | None
    created_at: datetime
    updated_at: datetime
    fields: list[FieldOut]
    table_fields: list[TableFieldOut]


class TemplatePage(PageInfo):
    templates: list[TemplateOut]


class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = Field(None, max_length=2000)
    icon_name: str | None = Field(None, max_length=100)
    color: str | None = Field(None, max_length=20)


class CategoryOut(FromModel):
    id: int
    name: str
    description: str | None
    is_system: bool
    icon_name: str | None
    color: str | None
    order_index: int


class CategoryList(BaseModel):
    categories: list[CategoryOut]
    total: int


class SuggestionRequest(BaseModel):
    file_id: str
    prompt: str | None = Field(None, max_length=2000)


class SuggestedFieldOut(FromModel):
    name: str
    type: str
    description: str


class SuggestionOut(BaseModel):
    suggested_fields: list[SuggestedFieldOut]
    suggested_table_fields: list[SuggestedFieldOut]
    confidence: float
    reasoning: str
    fields_count: int
    table_fields_count: int


class TemplateReading(BaseModel):
    """One-off reading, to try a template. Nothing is stored."""

    template_id: int
    template_name: str
    filename: str
    status: str
    message: str
    extracted_data: dict[str, Any]
    table_data: list[dict[str, Any]]
    confidence_scores: dict[str, float]
    field_locations: dict[str, dict[str, int]]
    table_row_locations: list[dict[str, int] | None]
    pages: int
