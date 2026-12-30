"""Creates the workspace of a new user and describes it."""

import re
import secrets
import unicodedata
import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import BillingHistory, Subscription, Tenant, TenantMembership
from app.services import extractions, instances


def find(db: Session, user_id: uuid.UUID) -> Tenant | None:
    return db.scalar(
        select(Tenant).join(TenantMembership).where(TenantMembership.user_id == user_id)
    )


def sign_up(db: Session, user_id: uuid.UUID, company_name: str) -> Tenant:
    """Safe to call twice: the browser may do so when it comes back from the sign-in page."""
    if tenant := find(db, user_id):
        return tenant
    tenant = Tenant(name=company_name, slug=_slug(company_name))
    db.add(tenant)
    db.flush()
    db.add(TenantMembership(user_id=user_id, tenant_id=tenant.id))
    try:
        db.commit()
    except IntegrityError:
        # The other call won the race.
        db.rollback()
        if existing := find(db, user_id):
            return existing
        raise
    return tenant


def describe(db: Session, user_id: uuid.UUID) -> dict:
    tenant = find(db, user_id)
    if tenant is None:
        return {
            "user_id": user_id,
            "tenants": [],
            "subscription": None,
            "usage": {"instances": 0, "documents": 0},
        }
    subscription = db.scalar(
        select(Subscription)
        .where(Subscription.tenant_id == tenant.id)
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )
    return {
        "user_id": user_id,
        "tenants": [tenant],
        "subscription": subscription,
        "usage": {
            "instances": instances.count(db, tenant.id),
            "documents": extractions.count(db, tenant.id),
        },
    }


def invoices(db: Session, tenant_id: uuid.UUID) -> list[BillingHistory]:
    return list(
        db.scalars(
            select(BillingHistory)
            .where(BillingHistory.tenant_id == tenant_id)
            .order_by(BillingHistory.created_at.desc())
            .limit(100)
        )
    )


def _slug(name: str) -> str:
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    base = re.sub(r"[^a-z0-9]+", "-", plain).strip("-")[:60] or "workspace"
    return f"{base}-{secrets.token_hex(4)}"
