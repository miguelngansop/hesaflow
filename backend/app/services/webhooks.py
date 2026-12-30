"""Outgoing webhooks: tells another system that a document was read."""

import hashlib
import hmac
import ipaddress
import json
import socket
import uuid
from dataclasses import dataclass
from urllib.parse import urlsplit

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.errors import InvalidRequest, NotFound
from app.models import InstanceExtraction, WebhookConfig
from app.models.mixins import utcnow
from app.schemas.integration import WebhookIn
from app.services import instances

TIMEOUT_SECONDS = 10
EVENTS = {
    "completed": "extraction.completed",
    "invalid": "extraction.invalid",
    "error": "extraction.failed",
}


@dataclass(frozen=True)
class Delivery:
    status_code: int | None = None
    error: str | None = None

    @property
    def delivered(self) -> bool:
        return self.status_code is not None and self.status_code < 300

    @property
    def retryable(self) -> bool:
        """A refusal (4xx) is final. A silence or a server error is worth another try."""
        return self.status_code is None or self.status_code >= 500 or self.status_code == 429


def find(db: Session, tenant_id: uuid.UUID, instance_id: int) -> WebhookConfig | None:
    return db.scalar(
        select(WebhookConfig).where(
            WebhookConfig.tenant_id == tenant_id, WebhookConfig.instance_id == instance_id
        )
    )


def get(db: Session, tenant_id: uuid.UUID, instance_id: int) -> WebhookConfig:
    webhook = find(db, tenant_id, instance_id)
    if webhook is None:
        raise NotFound("Aucun webhook n'est configuré pour cette instance.")
    return webhook


def save(db: Session, tenant_id: uuid.UUID, instance_id: int, data: WebhookIn) -> WebhookConfig:
    instances.get(db, tenant_id, instance_id)
    url = str(data.url)
    resolve_public(url)
    webhook = find(db, tenant_id, instance_id)
    if webhook is None:
        webhook = WebhookConfig(tenant_id=tenant_id, instance_id=instance_id)
        db.add(webhook)
    webhook.url, webhook.enabled = url, data.enabled
    if data.secret is not None:
        webhook.secret = data.secret
    db.commit()
    return webhook


def delete(db: Session, tenant_id: uuid.UUID, instance_id: int) -> None:
    db.delete(get(db, tenant_id, instance_id))
    db.commit()


def payload_for(extraction: InstanceExtraction) -> dict:
    return {
        "event": EVENTS[extraction.status],
        "sent_at": utcnow().isoformat(),
        "instance_id": extraction.instance_id,
        "extraction": {
            "id": extraction.id,
            "file_id": extraction.file_id,
            "filename": extraction.filename,
            "status": extraction.status,
            "extracted_data": extraction.extracted_data,
            "confidence_scores": extraction.confidence_scores,
            "error": (extraction.extraction_metadata or {}).get("error"),
        },
    }


def test_payload(instance_id: int) -> dict:
    return {
        "event": "webhook.test",
        "sent_at": utcnow().isoformat(),
        "instance_id": instance_id,
        "extraction": None,
    }


def sign(body: bytes, secret: str) -> str:
    return "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()


def resolve_public(url: str) -> str:
    """Checks the address and returns the IP to connect to.

    Without this, a customer could make the server call its own private network (SSRF).
    """
    parts = urlsplit(url)
    if parts.scheme != "https" and not settings.debug:
        raise InvalidRequest("L'adresse du webhook doit commencer par https://.")
    if parts.username or parts.password:
        raise InvalidRequest("L'adresse du webhook ne doit pas contenir d'identifiants.")
    port = parts.port or (443 if parts.scheme == "https" else 80)
    try:
        found = socket.getaddrinfo(parts.hostname, port, type=socket.SOCK_STREAM)
    except (OSError, UnicodeError) as error:
        raise InvalidRequest("L'adresse du webhook est introuvable.") from error
    addresses = [item[4][0] for item in found]
    if not all(ipaddress.ip_address(address).is_global for address in addresses):
        raise InvalidRequest("L'adresse du webhook doit être publique.")
    return addresses[0]


def send(webhook: WebhookConfig, payload: dict) -> Delivery:
    """One attempt. The signature covers the exact bytes that are sent."""
    body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode()
    headers = {"Content-Type": "application/json", "User-Agent": "Hesaflow-Webhook/1.0"}
    if webhook.secret:
        headers["X-Hesaflow-Signature"] = sign(body, webhook.secret)
    try:
        # Connect to the address that was just checked: a second DNS lookup could answer
        # something else. TLS still verifies the certificate of the original host name.
        url = httpx.URL(webhook.url)
        headers["Host"] = url.netloc.decode()
        with httpx.Client(timeout=TIMEOUT_SECONDS, follow_redirects=False) as client:
            response = client.post(
                url.copy_with(host=resolve_public(webhook.url)),
                content=body,
                headers=headers,
                extensions={"sni_hostname": url.host},
            )
    except InvalidRequest as error:
        return Delivery(error=error.message)
    except httpx.TimeoutException:
        return Delivery(error="Le serveur n'a pas répondu à temps.")
    except httpx.HTTPError:
        return Delivery(error="La connexion au serveur a échoué.")
    if response.status_code >= 300:
        return Delivery(response.status_code, f"Le serveur a répondu {response.status_code}.")
    return Delivery(response.status_code)
