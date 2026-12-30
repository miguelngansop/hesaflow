import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from app.schemas import FromModel, Name


class SignupIn(BaseModel):
    company_name: Name


class TenantOut(FromModel):
    id: uuid.UUID
    name: str
    slug: str
    plan: str


class SignupOut(BaseModel):
    tenant: TenantOut


class SubscriptionOut(FromModel):
    status: str
    plan: str
    trial_end: datetime | None
    cancel_at_period_end: bool


class Usage(BaseModel):
    instances: int
    documents: int


class MeOut(BaseModel):
    user_id: uuid.UUID
    tenants: list[TenantOut]
    subscription: SubscriptionOut | None
    usage: Usage


class InvoiceOut(FromModel):
    id: uuid.UUID
    invoice_id: str
    plan_name: str
    amount_cents: int
    currency: str
    status: str
    hosted_invoice_url: str | None
    invoice_pdf: str | None
    period_start: datetime | None
    period_end: datetime | None
    created_at: datetime


class InvoiceList(BaseModel):
    invoices: list[InvoiceOut]
    total: int


class CheckoutIn(BaseModel):
    plan: Literal["pro", "enterprise"]


class RedirectOut(BaseModel):
    url: str
