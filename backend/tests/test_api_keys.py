from datetime import timedelta

import pytest

from app.models import InstanceAPIKey
from app.models.mixins import utcnow


@pytest.fixture
def instance(member) -> int:
    return member.new_instance()["id"]


@pytest.fixture
def new_key(member, instance):
    def create(*scopes: str, **options) -> dict:
        body = {"key_name": "ERP", "scopes": scopes, **options}
        answer = member.post(f"/api/instances/{instance}/api-keys", json=body)
        assert answer.status_code == 201, answer.text
        return answer.json()

    return create


def call(client, method: str, url: str, key: dict, **options):
    return client.request(method, url, headers={"X-API-Key": key["key_secret"]}, **options)


def test_the_secret_is_shown_once_and_stored_hashed(member, instance, new_key, db):
    key = new_key("read")
    assert key["key_secret"].startswith("hf_live_")
    listed = member.get(f"/api/instances/{instance}/api-keys")
    assert key["key_secret"] not in listed.text
    assert listed.json()["api_keys"][0]["key_prefix"] == key["key_secret"][:12]
    stored = db.get(InstanceAPIKey, key["id"])
    assert key["key_secret"] not in str(vars(stored))


def test_each_scope_opens_only_its_routes(client, instance, new_key, model, pdf):
    read, write, delete = new_key("read"), new_key("write"), new_key("delete")
    base = f"/api/instances/{instance}"

    def upload(key):
        return call(client, "POST", f"{base}/upload", key, files={"file": ("a.pdf", pdf)})

    sent = upload(write)
    assert sent.status_code == 202
    extraction = f"{base}/extractions/{sent.json()['extraction_id']}"

    assert upload(read).status_code == 403
    assert upload(delete).status_code == 403
    assert call(client, "GET", f"{extraction}/status", write).status_code == 403
    assert call(client, "GET", f"{extraction}/status", read).json()["source"] == "api"
    assert call(client, "GET", base, read).status_code == 200
    assert call(client, "GET", f"{base}/extractions", read).json()["total"] == 1
    assert call(client, "DELETE", extraction, read).status_code == 403
    assert call(client, "DELETE", extraction, delete).status_code == 204


def test_a_key_does_not_open_anything_else(client, member, instance, new_key):
    key = new_key("read", "write", "delete")
    other = member.new_instance()["id"]
    assert call(client, "GET", f"/api/instances/{other}", key).status_code == 404
    for method, url in [
        ("GET", "/api/instances"),
        ("GET", "/api/templates"),
        ("GET", "/api/saas/me"),
        ("GET", f"/api/instances/{instance}/api-keys"),
        ("DELETE", f"/api/instances/{instance}"),
        ("PUT", f"/api/instances/{instance}/webhook"),
    ]:
        assert call(client, method, url, key).status_code == 401, url


def test_unknown_disabled_and_expired_keys_are_refused(client, member, instance, new_key, db):
    url = f"/api/instances/{instance}"
    assert call(client, "GET", url, {"key_secret": "hf_live_unknown"}).status_code == 401
    assert call(client, "GET", url, {"key_secret": ""}).status_code == 401

    disabled = new_key("read")
    member.put(f"{url}/api-keys/{disabled['id']}", json={"is_active": False})
    assert call(client, "GET", url, disabled).status_code == 401

    expired = new_key("read", expires_at=(utcnow() + timedelta(hours=1)).isoformat())
    assert call(client, "GET", url, expired).status_code == 200
    db.get(InstanceAPIKey, expired["id"]).expires_at = utcnow() - timedelta(seconds=1)
    db.commit()
    assert call(client, "GET", url, expired).status_code == 401


def test_use_is_counted(client, member, instance, new_key):
    key = new_key("read")
    for _ in range(3):
        call(client, "GET", f"/api/instances/{instance}", key)
    listed = member.get(f"/api/instances/{instance}/api-keys").json()["api_keys"][0]
    assert listed["usage_count"] == 3
    assert listed["last_used_at"]


def test_the_hourly_limit_is_applied(client, instance, new_key, monkeypatch):
    seen = []
    monkeypatch.setattr("app.rate_limit.check", lambda *args: seen.append(args))
    key = new_key("read", rate_limit_per_hour=7)
    call(client, "GET", f"/api/instances/{instance}", key)
    assert seen == [("api-key", str(key["id"]), 7, 3600)]


def test_a_key_needs_a_known_scope(member, instance):
    url = f"/api/instances/{instance}/api-keys"
    for scopes in ([], ["admin"]):
        assert member.post(url, json={"key_name": "x", "scopes": scopes}).status_code == 422


def test_a_key_can_be_edited_and_deleted(client, member, instance, new_key):
    key = new_key("read", expires_at="2099-01-01T00:00:00Z")
    url = f"/api/instances/{instance}/api-keys/{key['id']}"
    edited = member.put(url, json={"key_name": "Comptabilité", "expires_at": None}).json()
    assert (edited["key_name"], edited["expires_at"], edited["scopes"]) == (
        "Comptabilité",
        None,
        ["read"],
    )
    assert member.delete(url).status_code == 204
    assert call(client, "GET", f"/api/instances/{instance}", key).status_code == 401
