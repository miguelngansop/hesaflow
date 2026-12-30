"""Document templates: which fields to read on a kind of document."""

from sqlalchemy import JSON, Boolean, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.config import SYSTEM_TENANT_ID
from app.models.database import Base
from app.models.mixins import TenantOwned, Timestamped


class TemplateCategory(TenantOwned, Timestamped, Base):
    __tablename__ = "template_categories"
    __table_args__ = (
        UniqueConstraint("name", "tenant_id", name="uq_template_categories_name_tenant"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    description: Mapped[str | None] = mapped_column(Text)
    is_system: Mapped[bool] = mapped_column(Boolean, default=False)
    icon_name: Mapped[str | None] = mapped_column(String(100))
    color: Mapped[str | None] = mapped_column(String(20))
    order_index: Mapped[int] = mapped_column(Integer, default=0)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_by: Mapped[str | None] = mapped_column(String(320))


class DocumentTemplate(TenantOwned, Timestamped, Base):
    __tablename__ = "document_templates"
    __table_args__ = (
        UniqueConstraint("name", "tenant_id", name="uq_document_templates_name_tenant"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    description: Mapped[str | None] = mapped_column(Text)
    category_id: Mapped[int] = mapped_column(ForeignKey("template_categories.id"), index=True)
    icon_name: Mapped[str | None] = mapped_column(String(100))
    status: Mapped[str] = mapped_column(String(20), default="active")
    tags: Mapped[list] = mapped_column(JSON, default=list)
    created_by: Mapped[str | None] = mapped_column(String(320))

    category_obj: Mapped[TemplateCategory] = relationship(lazy="joined")
    fields: Mapped[list["TemplateField"]] = relationship(
        cascade="all, delete-orphan", order_by="TemplateField.order_index"
    )
    table_fields: Mapped[list["TemplateTableField"]] = relationship(
        cascade="all, delete-orphan", order_by="TemplateTableField.order_index"
    )

    @property
    def category(self) -> str:
        return self.category_obj.name

    @property
    def is_system(self) -> bool:
        return self.tenant_id == SYSTEM_TENANT_ID


class FieldColumns:
    """A field to extract, on a template or on an instance."""

    name: Mapped[str] = mapped_column(String(255))
    type: Mapped[str] = mapped_column(String(50))
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    default_value: Mapped[str | None] = mapped_column(String(500))
    options: Mapped[list | None] = mapped_column(JSON)
    description: Mapped[str | None] = mapped_column(Text)
    validation_rules: Mapped[dict | None] = mapped_column(JSON)
    order_index: Mapped[int] = mapped_column(Integer, default=0)


class TableFieldColumns:
    """A column of the line-item table, on a template or on an instance."""

    name: Mapped[str] = mapped_column(String(255))
    type: Mapped[str] = mapped_column(String(50))
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    width: Mapped[int] = mapped_column(Integer, default=100)
    description: Mapped[str | None] = mapped_column(Text)
    order_index: Mapped[int] = mapped_column(Integer, default=0)


class TemplateField(FieldColumns, TenantOwned, Timestamped, Base):
    __tablename__ = "template_fields"

    id: Mapped[int] = mapped_column(primary_key=True)
    template_id: Mapped[int] = mapped_column(
        ForeignKey("document_templates.id", ondelete="CASCADE"), index=True
    )


class TemplateTableField(TableFieldColumns, TenantOwned, Timestamped, Base):
    __tablename__ = "template_table_fields"

    id: Mapped[int] = mapped_column(primary_key=True)
    template_id: Mapped[int] = mapped_column(
        ForeignKey("document_templates.id", ondelete="CASCADE"), index=True
    )
