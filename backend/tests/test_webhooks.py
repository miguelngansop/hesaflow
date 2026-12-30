import hashlib
import hmac
import json

import httpx
import pytest

from app import worker
from app.config import settings
from app.errors import ExtractionError, InvalidRequest
from app.models import WebhookConfig
from app.services import webhooks

SECRET = "a-secret-shared-with-the-erp"


@pytest.fixture
def resolve(monkeypatch):
    """DNS answers by host name. Anything else is a public address."""
    known: dict[str, str] = {}
    monkeypatch.setattr(
        "socket.getaddrinfo",
        lambda host, port, **_: [(0, 0, 0, "", (known.get(host, "93.184.216.34"), port))],
    )
    return known


@pytest.fixture
def receiver(monkeypatch, resolve):
    """The customer's server: `received` holds the requests, `status` is what it answers."""

    class Receiver:
        status: int | None = 200
        received: list[httpx.Request]

        def __init__(self) -> None:
            self.received = []

        def __call__(self, request: httpx.Request) -> httpx.Response:
            self.received.append(request)
            if self.status is None:
                raise httpx.ConnectTimeout("silence", request=request)
            return httpx.Response(self.status)

    receiver, client = Receiver(), httpx.Client
    monkeypatch.setattr(
        webhooks.httpx,
        "Client",
        lambda **options: client(transport=httpx.MockTransport(receiver), **options),
    )
    return receiver


@pytest.fixture
def instance(member, resolve) -> int:
    instance = member.new_instance()["id"]
    body = {"url": "https://erp.example.com/hook", "secret": SECRET}
    assert member.put(f"/api/instances/{instance}/webhook", json=body).status_code == 200
    return instance


def test_a_reading_is_announced_and_signed(member, instance, model, pdf, receiver):
    member.upload(instance, pdf)
    [request] = receiver.received
    body = request.read()
    expected = hmac.new(SECRET.encode(), body, hashlib.sha256).hexdigest()
    assert request.headers["X-Hesaflow-Signature"] == f"sha256={expected}"
    event = json.loads(body)
    assert event["event"] == "extraction.completed"
    assert event["extraction"]["extracted_data"]["Fournisseur"] == "Papeterie"

    model.answers = [ExtractionError("Illisible")]
    member.upload(instance, pdf)
    event = json.loads(receiver.received[1].read())
    assert (event["event"], event["extraction"]["error"]) == ("extraction.failed", "Illisible")


def test_the_checked_address_is_the_one_called(member, instance, model, pdf, receiver):
    """A second DNS lookup could point to a private address."""
    member.upload(instance, pdf)
    [request] = receiver.received
    assert request.url.host == "93.184.216.34"
    assert request.headers["Host"] == "erp.example.com"
    assert request.extensions["sni_hostname"] == "erp.example.com"


@pytest.mark.parametrize(
    ("status", "attempts"), [(200, 1), (302, 1), (410, 1), (429, 6), (500, 6), (None, 6)]
)
def test_only_passing_failures_are_sent_again(
    member, instance, model, pdf, receiver, status, attempts
):
    receiver.status = status
    member.upload(instance, pdf)
    assert len(receiver.received) == attempts


def test_a_disabled_webhook_is_silent(member, instance, model, pdf, receiver):
    body = {"url": "https://erp.example.com/hook", "enabled": False}
    member.put(f"/api/instances/{instance}/webhook", json=body)
    member.upload(instance, pdf)
    assert receiver.received == []


def test_the_secret_is_kept_but_never_returned(member, instance, db):
    url = f"/api/instances/{instance}/webhook"
    changed = member.put(url, json={"url": "https://erp.example.com/v2"})
    assert changed.json() == {
        "url": "https://erp.example.com/v2",
        "enabled": True,
        "has_secret": True,
    }
    assert SECRET not in member.get(url).text
    assert db.query(WebhookConfig).filter_by(instance_id=instance).one().secret == SECRET
    assert member.delete(url).status_code == 204
    assert member.get(url).status_code == 404


@pytest.mark.parametrize(
    "address",
    ["127.0.0.1", "10.0.0.5", "192.168.1.1", "169.254.169.254", "::1", "fd00::1", "0.0.0.0"],  # noqa: S104
)
def test_private_addresses_are_refused(member, resolve, address):
    instance = member.new_instance()["id"]
    resolve["internal.example.com"] = address
    answer = member.put(
        f"/api/instances/{instance}/webhook", json={"url": "https://internal.example.com/"}
    )
    assert answer.status_code == 400
    assert "publique" in answer.json()["message"]


def test_an_address_that_becomes_private_is_not_called(member, instance, receiver, resolve):
    resolve["erp.example.com"] = "10.0.0.5"
    answer = member.post(f"/api/instances/{instance}/webhook/test").json()
    assert (answer["delivered"], answer["status_code"]) == (False, None)
    assert receiver.received == []


def test_production_requires_https(monkeypatch, resolve):
    monkeypatch.setattr(settings, "debug", False)
    with pytest.raises(InvalidRequest, match="https"):
        webhooks.resolve_public("http://erp.example.com/")
    with pytest.raises(InvalidRequest, match="identifiants"):
        webhooks.resolve_public("https://user:pass@erp.example.com/")


def test_the_test_button_reports_what_happened(member, instance, receiver):
    url = f"/api/instances/{instance}/webhook/test"
    assert member.post(url).json() == {"delivered": True, "status_code": 200, "error": None}
    receiver.status = 500
    failed = member.post(url).json()
    assert (failed["delivered"], failed["status_code"]) == (False, 500)
    assert len(receiver.received) == 2


def test_a_deleted_extraction_is_not_announced(member, instance, receiver):
    worker.send_webhook(str(member.tenant_id), 999_999)
    assert receiver.received == []
