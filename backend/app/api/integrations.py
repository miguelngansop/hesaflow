"""API keys and webhook of an instance."""

from fastapi import APIRouter

from app.auth import Db, Member
from app.models import WebhookConfig
from app.schemas.integration import (
    ApiKeyCreate,
    ApiKeyCreated,
    ApiKeyList,
    ApiKeyOut,
    ApiKeyUpdate,
    WebhookIn,
    WebhookOut,
    WebhookTestOut,
)
from app.services import api_keys, webhooks

router = APIRouter(prefix="/instances/{instance_id}", tags=["integrations"])


@router.get("/api-keys", response_model=ApiKeyList)
def list_keys(instance_id: int, caller: Member, db: Db):
    return {"api_keys": api_keys.list_for(db, caller.tenant_id, instance_id)}


@router.post("/api-keys", response_model=ApiKeyCreated, status_code=201)
def create_key(instance_id: int, data: ApiKeyCreate, caller: Member, db: Db):
    key, secret = api_keys.create(db, caller.tenant_id, instance_id, data)
    return ApiKeyCreated(**ApiKeyOut.model_validate(key).model_dump(), key_secret=secret)


@router.put("/api-keys/{key_id}", response_model=ApiKeyOut)
def update_key(instance_id: int, key_id: int, data: ApiKeyUpdate, caller: Member, db: Db):
    return api_keys.change(db, caller.tenant_id, instance_id, key_id, data)


@router.delete("/api-keys/{key_id}", status_code=204)
def delete_key(instance_id: int, key_id: int, caller: Member, db: Db) -> None:
    api_keys.delete(db, caller.tenant_id, instance_id, key_id)


def _describe(webhook: WebhookConfig) -> WebhookOut:
    return WebhookOut(url=webhook.url, enabled=webhook.enabled, has_secret=bool(webhook.secret))


@router.get("/webhook", response_model=WebhookOut)
def get_webhook(instance_id: int, caller: Member, db: Db):
    return _describe(webhooks.get(db, caller.tenant_id, instance_id))


@router.put("/webhook", response_model=WebhookOut)
def save_webhook(instance_id: int, data: WebhookIn, caller: Member, db: Db):
    return _describe(webhooks.save(db, caller.tenant_id, instance_id, data))


@router.delete("/webhook", status_code=204)
def delete_webhook(instance_id: int, caller: Member, db: Db) -> None:
    webhooks.delete(db, caller.tenant_id, instance_id)


@router.post("/webhook/test", response_model=WebhookTestOut)
def test_webhook(instance_id: int, caller: Member, db: Db):
    """Sends one test event to the saved address, without retrying."""
    webhook = webhooks.get(db, caller.tenant_id, instance_id)
    delivery = webhooks.send(webhook, webhooks.test_payload(instance_id))
    return WebhookTestOut(
        delivered=delivery.delivered, status_code=delivery.status_code, error=delivery.error
    )
