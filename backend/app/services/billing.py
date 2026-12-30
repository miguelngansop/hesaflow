"""Stripe subscriptions.

Stripe holds the truth. Webhooks can arrive twice or out of order, so a subscription
event only says "look again": the current state is then read from Stripe.
"""

import json
import logging
import uuid
from datetime import UTC, datetime
from functools import lru_cache

import stripe
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.errors import InvalidRequest, NotFound, ServiceUnavailable
from app.models import BillingHistory, Subscription, Tenant

logger = logging.getLogger(__name__)

# `past_due` keeps access while Stripe retries the card.
PAID_STATUSES = {"active", "trialing", "past_due"}


@lru_cache(maxsize=1)
def _client() -> stripe.StripeClient:
    if not settings.stripe_secret_key:
        raise ServiceUnavailable("Le paiement n'est pas configuré sur ce serveur.")
    return stripe.StripeClient(settings.stripe_secret_key)


def create_checkout(db: Session, tenant_id: uuid.UUID, plan: str, email: str | None) -> str:
    """Address of the Stripe payment page for a plan."""
    price = settings.stripe_prices.get(plan)
    if price is None:
        raise ServiceUnavailable("Ce forfait n'est pas en vente sur ce serveur.")
    tenant = db.get_one(Tenant, tenant_id)
    # On the subscription too: later events do not carry the checkout session.
    metadata = {"tenant_id": str(tenant_id)}
    params: stripe.params.checkout.SessionCreateParams = {
        "mode": "subscription",
        "line_items": [{"price": price, "quantity": 1}],
        "success_url": f"{settings.app_url}/account?payment=success",
        "cancel_url": f"{settings.app_url}/pricing",
        "allow_promotion_codes": True,
        "metadata": metadata,
        "subscription_data": {"metadata": metadata},
    }
    if tenant.stripe_customer_id:
        params["customer"] = tenant.stripe_customer_id
    elif email:
        params["customer_email"] = email
    try:
        session = _client().v1.checkout.sessions.create(params)
    except stripe.StripeError as error:
        raise _unavailable(error) from error
    return session.url or ""


def create_portal(db: Session, tenant_id: uuid.UUID) -> str:
    """Address of the Stripe page where a customer manages their subscription."""
    tenant = db.get_one(Tenant, tenant_id)
    if not tenant.stripe_customer_id:
        raise NotFound("Cet espace de travail n'a pas encore d'abonnement.")
    try:
        session = _client().v1.billing_portal.sessions.create(
            {"customer": tenant.stripe_customer_id, "return_url": f"{settings.app_url}/account"}
        )
    except stripe.StripeError as error:
        raise _unavailable(error) from error
    return session.url


def read_event(payload: bytes, signature: str | None) -> dict:
    """The event, once its signature is checked."""
    if not settings.stripe_webhook_secret:
        raise ServiceUnavailable("Le paiement n'est pas configuré sur ce serveur.")
    try:
        stripe.WebhookSignature.verify_header(
            payload, signature, settings.stripe_webhook_secret, tolerance=300
        )
        return json.loads(payload)
    except (stripe.SignatureVerificationError, ValueError) as error:
        raise InvalidRequest("Signature invalide.") from error


def handle_event(db: Session, event: dict) -> None:
    data = event["data"]["object"]
    match event["type"]:
        case "checkout.session.completed" if data.get("subscription"):
            _sync_subscription(db, data["subscription"])
        case (
            "customer.subscription.created"
            | "customer.subscription.updated"
            | "customer.subscription.deleted"
        ):
            _sync_subscription(db, data["id"])
        case "invoice.paid":
            _record_invoice(db, data)


def _sync_subscription(db: Session, subscription_id: str) -> None:
    try:
        current = _client().v1.subscriptions.retrieve(subscription_id).to_dict()
    except stripe.StripeError as error:
        # Stripe will send the event again.
        raise _unavailable(error) from error
    tenant = _find_tenant(db, current.get("metadata"), current["customer"])
    if tenant is None:
        return
    price = current["items"]["data"][0]["price"]["id"]
    plan = next((code for code, known in settings.stripe_prices.items() if known == price), None)
    if plan is None:
        logger.error("Subscription %s uses a price that is not configured", subscription_id)
        return

    subscription = db.get(Subscription, subscription_id)
    if subscription is None:
        subscription = Subscription(id=subscription_id, tenant_id=tenant.id)
        db.add(subscription)
    subscription.plan = plan
    subscription.status = current["status"]
    subscription.trial_end = _date(current.get("trial_end"))
    subscription.cancel_at_period_end = bool(current.get("cancel_at_period_end"))
    tenant.stripe_customer_id = current["customer"]
    db.flush()

    # Another subscription may still be paid when this one ends.
    paid = db.scalar(
        select(Subscription.plan)
        .where(Subscription.tenant_id == tenant.id, Subscription.status.in_(PAID_STATUSES))
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )
    tenant.plan = paid or "free"
    db.commit()


def _record_invoice(db: Session, invoice: dict) -> None:
    if db.scalar(select(BillingHistory.id).where(BillingHistory.invoice_id == invoice["id"])):
        return
    details = (invoice.get("parent") or {}).get("subscription_details") or {}
    tenant = _find_tenant(db, details.get("metadata"), invoice.get("customer"))
    if tenant is None:
        return
    db.add(
        BillingHistory(
            tenant_id=tenant.id,
            invoice_id=invoice["id"],
            subscription_id=details.get("subscription"),
            plan_name=tenant.plan,
            amount_cents=invoice["amount_paid"],
            currency=invoice["currency"],
            status=invoice["status"],
            hosted_invoice_url=invoice.get("hosted_invoice_url"),
            invoice_pdf=invoice.get("invoice_pdf"),
            period_start=_date(invoice.get("period_start")),
            period_end=_date(invoice.get("period_end")),
        )
    )
    db.commit()


def _find_tenant(db: Session, metadata: dict | None, customer: str | None) -> Tenant | None:
    tenant = None
    if tenant_id := (metadata or {}).get("tenant_id"):
        tenant = db.get(Tenant, uuid.UUID(tenant_id))
    if tenant is None and customer:
        tenant = db.scalar(select(Tenant).where(Tenant.stripe_customer_id == customer))
    if tenant is None:
        logger.error("Stripe event for an unknown workspace (customer %s)", customer)
    return tenant


def _date(timestamp: int | None) -> datetime | None:
    return datetime.fromtimestamp(timestamp, UTC) if timestamp else None


def _unavailable(error: stripe.StripeError) -> ServiceUnavailable:
    logger.error("Stripe error: %s", error.code or type(error).__name__)
    return ServiceUnavailable("Le service de paiement est momentanément indisponible.")
