import json
import time
import uuid
from types import SimpleNamespace

import pytest
import stripe

from app.models import BillingHistory, Subscription, Tenant
from app.services import billing


@pytest.fixture
def stripe_api(monkeypatch):
    """Stripe's side: `subscriptions` by id, and the parameters of the calls it received."""
    api = SimpleNamespace(subscriptions={}, checkouts=[], portals=[])

    def record(calls: list, url: str):
        return lambda params: calls.append(params) or SimpleNamespace(url=url)

    def retrieve(subscription_id: str):
        return SimpleNamespace(to_dict=lambda: api.subscriptions[subscription_id])

    v1 = SimpleNamespace(
        checkout=SimpleNamespace(
            sessions=SimpleNamespace(create=record(api.checkouts, "https://pay.example/1"))
        ),
        billing_portal=SimpleNamespace(
            sessions=SimpleNamespace(create=record(api.portals, "https://portal.example/1"))
        ),
        subscriptions=SimpleNamespace(retrieve=retrieve),
    )
    monkeypatch.setattr(billing, "_client", lambda: SimpleNamespace(v1=v1))
    return api


def subscription(tenant_id, status="active", price="price_pro", customer="cus_1", **extra) -> dict:
    return {
        "id": "sub",
        "customer": customer,
        "status": status,
        "metadata": {"tenant_id": str(tenant_id)} if tenant_id else {},
        "items": {"data": [{"price": {"id": price}}]},
        **extra,
    }


def send(client, kind: str, data: dict, secret="whsec_test", age=0):
    body = json.dumps({"type": kind, "data": {"object": data}})
    timestamp = int(time.time()) - age
    signature = stripe.WebhookSignature._compute_signature(f"{timestamp}.{body}", secret)
    return client.post(
        "/api/stripe/webhook",
        content=body,
        headers={"Stripe-Signature": f"t={timestamp},v1={signature}"},
    )


def plan_of(db, member) -> str:
    db.expire_all()
    return db.get(Tenant, member.tenant_id).plan


def test_checkout_uses_the_server_price_and_carries_the_tenant(member, stripe_api):
    answer = member.post("/api/stripe/create-checkout-session", json={"plan": "pro"})
    assert answer.json() == {"url": "https://pay.example/1"}
    [sent] = stripe_api.checkouts
    assert sent["line_items"] == [{"price": "price_pro", "quantity": 1}]
    assert sent["subscription_data"]["metadata"] == {"tenant_id": str(member.tenant_id)}
    body = {"plan": "price_from_another_account"}
    assert member.post("/api/stripe/create-checkout-session", json=body).status_code == 422


def test_the_plan_follows_the_subscription(client, member, stripe_api, db):
    sub, customer = f"sub_{uuid.uuid4()}", f"cus_{uuid.uuid4()}"
    for status, price, expected in [
        ("trialing", "price_pro", "pro"),
        ("active", "price_enterprise", "enterprise"),
        ("past_due", "price_enterprise", "enterprise"),
        ("canceled", "price_enterprise", "free"),
    ]:
        stripe_api.subscriptions[sub] = subscription(member.tenant_id, status, price, customer)
        assert send(client, "customer.subscription.updated", {"id": sub}).status_code == 200
        assert plan_of(db, member) == expected
    assert member.get("/api/saas/me").json()["subscription"]["status"] == "canceled"

    member.post("/api/stripe/create-portal-session")
    assert stripe_api.portals[0]["customer"] == customer


def test_a_late_event_does_not_bring_back_an_old_plan(client, member, stripe_api, db):
    """The event says "active", but Stripe now says "canceled"."""
    sub = f"sub_{uuid.uuid4()}"
    stripe_api.subscriptions[sub] = subscription(member.tenant_id, "canceled", customer=sub)
    send(client, "customer.subscription.updated", {"id": sub, "status": "active"})
    assert plan_of(db, member) == "free"


def test_the_end_of_an_old_subscription_keeps_the_new_one(client, member, stripe_api, db):
    old, new, customer = f"old_{uuid.uuid4()}", f"new_{uuid.uuid4()}", f"cus_{uuid.uuid4()}"
    for sub, price in ((old, "price_pro"), (new, "price_enterprise")):
        stripe_api.subscriptions[sub] = subscription(
            member.tenant_id, price=price, customer=customer
        )
        send(client, "customer.subscription.created", {"id": sub})
    stripe_api.subscriptions[old]["status"] = "canceled"
    send(client, "customer.subscription.deleted", {"id": old})
    assert plan_of(db, member) == "enterprise"


def test_an_unknown_price_changes_nothing(client, member, stripe_api, db):
    sub = f"sub_{uuid.uuid4()}"
    stripe_api.subscriptions[sub] = subscription(member.tenant_id, price="price_unknown")
    assert send(client, "customer.subscription.updated", {"id": sub}).status_code == 200
    assert plan_of(db, member) == "free"
    assert db.get(Subscription, sub) is None


def test_an_invoice_is_recorded_once(client, member, stripe_api, db):
    invoice = {
        "id": f"in_{uuid.uuid4()}",
        "customer": "cus_x",
        "amount_paid": 4900,
        "currency": "usd",
        "status": "paid",
        "period_start": 1_790_000_000,
        "period_end": 1_792_600_000,
        "parent": {
            "subscription_details": {
                "subscription": "sub_1",
                "metadata": {"tenant_id": str(member.tenant_id)},
            }
        },
    }
    for _ in range(2):
        assert send(client, "invoice.paid", invoice).status_code == 200
    assert db.query(BillingHistory).filter_by(invoice_id=invoice["id"]).count() == 1
    [listed] = member.get("/api/saas/billing-history").json()["invoices"]
    assert (listed["amount_cents"], listed["currency"]) == (4900, "usd")


@pytest.mark.parametrize("options", [{"secret": "whsec_other"}, {"age": 3600}])
def test_a_bad_signature_is_refused(client, options):
    assert send(client, "invoice.paid", {}, **options).status_code == 400


def test_a_missing_signature_is_refused(client):
    assert client.post("/api/stripe/webhook", content="{}").status_code == 400


def test_the_portal_needs_a_customer(member, stripe_api):
    assert member.post("/api/stripe/create-portal-session").status_code == 404
