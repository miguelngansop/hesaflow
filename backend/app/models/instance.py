"""Extraction instances: a working copy of a template that receives documents."""

from datetime import datetime

from sqlalchemy import JSON, Float, ForeignKey, Integer, String, Text, func, select
from sqlalchemy.orm import Mapped, column_property, mapped_column, relationship

from app.models.database import Base
from app.models.mixins import TenantOwned, Timestamped, UtcDateTime
from app.models.template import FieldColumns, TableFieldColumns


class ExtractionInstance(TenantOwned, Timestamped, Base):
    """The template is copied, not referenced.

    Editing or deleting a template never changes the instances already in use, so
    `original_template_id` is informative and has no foreign key.
    """

    __tablename__ = "extraction_instances"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255), index=True)
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="active")
    original_template_id: Mapped[int | None] = mapped_column(Integer)
    original_template_name: Mapped[str | None] = mapped_column(String(255))
    tags: Mapped[list] = mapped_column(JSON, default=list)
    category: Mapped[str | None] = mapped_column(String(100))
    icon_name: Mapped[str | None] = mapped_column(String(100))
    created_by: Mapped[str | None] = mapped_column(String(320))

    fields: Mapped[list["InstanceField"]] = relationship(
        cascade="all, delete-orphan", order_by="InstanceField.order_index"
    )
    table_fields: Mapped[list["InstanceTableField"]] = relationship(
        cascade="all, delete-orphan", order_by="InstanceTableField.order_index"
    )


class InstanceField(FieldColumns, TenantOwned, Timestamped, Base):
    __tablename__ = "instance_fields"

    id: Mapped[int] = mapped_column(primary_key=True)
    instance_id: Mapped[int] = mapped_column(
        ForeignKey("extraction_instances.id", ondelete="CASCADE"), index=True
    )


class InstanceTableField(TableFieldColumns, TenantOwned, Timestamped, Base):
    __tablename__ = "instance_table_fields"

    id: Mapped[int] = mapped_column(primary_key=True)
    instance_id: Mapped[int] = mapped_column(
        ForeignKey("extraction_instances.id", ondelete="CASCADE"), index=True
    )


class InstanceExtraction(TenantOwned, Timestamped, Base):
    """One document and what was read on it."""

    __tablename__ = "instance_extractions"

    id: Mapped[int] = mapped_column(primary_key=True)
    instance_id: Mapped[int] = mapped_column(
        ForeignKey("extraction_instances.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[str] = mapped_column(String(20), default="processing", index=True)

    file_id: Mapped[str] = mapped_column(String(64), unique=True)
    filename: Mapped[str] = mapped_column(String(500))
    file_size: Mapped[int] = mapped_column(Integer)
    file_type: Mapped[str] = mapped_column(String(50))
    page_count: Mapped[int | None] = mapped_column(Integer)
    source: Mapped[str] = mapped_column(String(50), default="manual")

    extracted_data: Mapped[dict | None] = mapped_column(JSON)
    confidence_scores: Mapped[dict | None] = mapped_column(JSON)
    validation_result: Mapped[dict | None] = mapped_column(JSON)
    extraction_metadata: Mapped[dict | None] = mapped_column(JSON)

    started_at: Mapped[datetime | None] = mapped_column(UtcDateTime)
    completed_at: Mapped[datetime | None] = mapped_column(UtcDateTime)
    processing_seconds: Mapped[float | None] = mapped_column(Float)


class InstanceActivity(TenantOwned, Timestamped, Base):
    """Journal shown in the "Activities" tab."""

    __tablename__ = "instance_activities"

    id: Mapped[int] = mapped_column(primary_key=True)
    instance_id: Mapped[int] = mapped_column(
        ForeignKey("extraction_instances.id", ondelete="CASCADE"), index=True
    )
    extraction_id: Mapped[int | None] = mapped_column(
        ForeignKey("instance_extractions.id", ondelete="SET NULL")
    )
    activity_type: Mapped[str] = mapped_column(String(50))
    title: Mapped[str] = mapped_column(String(600))
    description: Mapped[str | None] = mapped_column(Text)
    actor: Mapped[str | None] = mapped_column(String(320))


# Computed by the database on every read: a stored counter would drift.
ExtractionInstance.extraction_count = column_property(
    select(func.count(InstanceExtraction.id))
    .where(InstanceExtraction.instance_id == ExtractionInstance.id)
    .correlate_except(InstanceExtraction)
    .scalar_subquery()
)
ExtractionInstance.last_extraction_date = column_property(
    select(func.max(InstanceExtraction.created_at))
    .where(InstanceExtraction.instance_id == ExtractionInstance.id)
    .correlate_except(InstanceExtraction)
    .scalar_subquery()
)
