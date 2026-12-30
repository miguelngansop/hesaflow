"""Importing this package registers every table on `Base.metadata` (used by Alembic)."""

from app.models.database import Base, SessionLocal, engine, get_db
from app.models.instance import (
    ExtractionInstance,
    InstanceActivity,
    InstanceExtraction,
    InstanceField,
    InstanceTableField,
)
from app.models.integration import InstanceAPIKey, WebhookConfig
from app.models.saas import BillingHistory, Subscription, Tenant, TenantMembership
from app.models.template import (
    DocumentTemplate,
    TemplateCategory,
    TemplateField,
    TemplateTableField,
)

__all__ = [
    "Base",
    "BillingHistory",
    "DocumentTemplate",
    "ExtractionInstance",
    "InstanceAPIKey",
    "InstanceActivity",
    "InstanceExtraction",
    "InstanceField",
    "InstanceTableField",
    "SessionLocal",
    "Subscription",
    "TemplateCategory",
    "TemplateField",
    "TemplateTableField",
    "Tenant",
    "TenantMembership",
    "WebhookConfig",
    "engine",
    "get_db",
]
