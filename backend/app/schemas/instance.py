from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

from app.schemas import FromModel, Name, PageInfo, Status
from app.schemas.template import FieldOut, TableFieldOut

ExtractionStatus = Literal["processing", "completed", "invalid", "error", "cancelled"]
Source = Literal["manual", "api", "batch"]


class InstanceCreate(BaseModel):
    name: Name
    description: str | None = Field(None, max_length=2000)
    status: Status = "active"
    tags: list[str] = Field(default_factory=list, max_length=20)
    category: str | None = Field(None, max_length=100)
    icon_name: str | None = Field(None, max_length=100)


class InstanceUpdate(BaseModel):
    name: Name | None = None
    description: str | None = Field(None, max_length=2000)
    status: Status | None = None
    tags: list[str] | None = Field(None, max_length=20)
    category: str | None = Field(None, max_length=100)
    icon_name: str | None = Field(None, max_length=100)


class InstanceOut(FromModel):
    id: int
    name: str
    description: str | None
    status: Status
    original_template_id: int | None
    original_template_name: str | None
    tags: list[str]
    category: str | None
    icon_name: str | None
    created_by: str | None
    created_at: datetime
    updated_at: datetime
    extraction_count: int
    last_extraction_date: datetime | None
    fields: list[FieldOut]
    table_fields: list[TableFieldOut]


class InstancePage(PageInfo):
    instances: list[InstanceOut]


class ExtractionOut(FromModel):
    id: int
    instance_id: int
    file_id: str
    filename: str
    file_size: int
    file_type: str
    status: ExtractionStatus
    source: Source
    page_count: int | None
    extracted_data: dict[str, Any] | None
    confidence_scores: dict[str, float] | None
    validation_result: dict[str, Any] | None
    extraction_metadata: dict[str, Any] | None
    created_at: datetime
    started_at: datetime | None
    completed_at: datetime | None


class ExtractionPage(PageInfo):
    extractions: list[ExtractionOut]


class ExtractionUpdate(BaseModel):
    """What a person may correct. Scores and locations belong to the reading."""

    status: Literal["completed", "invalid", "cancelled"] | None = None
    extracted_data: dict[str, Any] | None = None
    validation_result: dict[str, Any] | None = None


class ActivityOut(FromModel):
    id: int
    instance_id: int
    extraction_id: int | None
    activity_type: str
    title: str
    description: str | None
    actor: str | None
    created_at: datetime


class ActivityPage(PageInfo):
    activities: list[ActivityOut]


class RecentActivities(BaseModel):
    activities: list[ActivityOut]


class UploadOut(BaseModel):
    file_id: str
    filename: str
    file_size: int
    mime_type: str


class InstanceUploadOut(BaseModel):
    file_id: str
    filename: str
    instance_id: int
    extraction_id: int
    status: ExtractionStatus
    message: str
