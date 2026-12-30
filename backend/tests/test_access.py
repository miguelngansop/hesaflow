"""Who can call what. The most important file of the suite."""

import re
import uuid

import jwt
import pytest
from conftest import make_token
from cryptography.hazmat.primitives.asymmetric import ec

from app import auth
from app.main import app

PUBLIC = {
    ("GET", "/health"),
    ("POST", "/api/demo-requests"),
    ("POST", "/api/stripe/webhook"),  # Authenticated by its signature.
}


def all_routes() -> list[tuple[str, str]]:
    """Every route, as published in the OpenAPI schema."""
    return [
        (method.upper(), path)
        for path, operations in app.openapi()["paths"].items()
        for method in operations
    ]


@pytest.mark.parametrize(("method", "path"), [r for r in all_routes() if r not in PUBLIC])
def test_every_route_refuses_an_anonymous_call(client, method, path):
    answer = client.request(method, re.sub(r"\{\w+\}", "1", path))
    assert answer.status_code == 401, f"{method} {path} answered {answer.status_code}"


def test_the_list_of_public_routes_is_closed():
    assert set(all_routes()) >= PUBLIC
    assert len(all_routes()) > 25


@pytest.mark.parametrize(
    "token",
    [
        make_token(uuid.uuid4(), secret="another-secret-that-is-also-long-enough"),
        make_token(uuid.uuid4(), exp=1),
        make_token(uuid.uuid4(), exp=None),
        make_token(uuid.uuid4(), aud="anon"),
        make_token("not-a-uuid"),
        jwt.encode({"sub": str(uuid.uuid4()), "aud": "authenticated"}, None, "none"),
        "garbage",
    ],
    ids=["forged", "expired", "no expiry", "wrong audience", "bad subject", "unsigned", "garbage"],
)
def test_a_bad_token_is_refused(client, token):
    answer = client.get("/api/instances", headers={"Authorization": f"Bearer {token}"})
    assert answer.status_code == 401
    assert answer.json()["message"] == "Session invalide ou expirée."


def test_tokens_signed_with_a_public_key_are_checked(client, monkeypatch, member):
    key, other = ec.generate_private_key(ec.SECP256R1()), ec.generate_private_key(ec.SECP256R1())

    class Keys:
        def get_signing_key_from_jwt(self, _):
            return jwt.PyJWK.from_dict(
                jwt.algorithms.ECAlgorithm.to_jwk(key.public_key(), as_dict=True)
            )

    monkeypatch.setattr(auth, "_jwks_client", Keys)
    claims = jwt.decode(
        member.headers["Authorization"].split()[1], options={"verify_signature": False}
    )
    for signer, expected in ((key, 200), (other, 401)):
        token = jwt.encode(claims, signer, "ES256")
        answer = client.get("/api/instances", headers={"Authorization": f"Bearer {token}"})
        assert answer.status_code == expected


def test_a_user_without_workspace_reaches_no_data(client):
    headers = {"Authorization": f"Bearer {make_token(uuid.uuid4())}"}
    assert client.get("/api/instances", headers=headers).status_code == 403
    assert client.get("/api/templates", headers=headers).status_code == 403
    assert client.get("/api/saas/me", headers=headers).json()["tenants"] == []


def test_the_tenant_written_in_a_token_is_ignored(client, member):
    """`user_metadata` can be edited by the user from the browser."""
    metadata = {"tenant_id": str(member.tenant_id)}
    token = make_token(uuid.uuid4(), user_metadata=metadata, app_metadata=metadata)
    answer = client.get("/api/instances", headers={"Authorization": f"Bearer {token}"})
    assert answer.status_code == 403


def test_a_tenant_never_sees_the_data_of_another(new_member, model, pdf):
    owner, stranger = new_member(), new_member()
    template = owner.new_template()["id"]
    instance = owner.new_instance(template)["id"]
    document = owner.upload(instance, pdf).json()
    extraction = document["extraction_id"]
    key = owner.post(
        f"/api/instances/{instance}/api-keys", json={"key_name": "ERP", "scopes": ["read"]}
    ).json()["id"]
    upload = owner.post("/api/uploads", files={"file": ("a.pdf", pdf)}).json()["file_id"]
    own_instance = stranger.new_instance()["id"]

    attempts = [
        ("GET", f"/api/templates/{template}", None),
        ("PUT", f"/api/templates/{template}", {"name": "Volé"}),
        ("DELETE", f"/api/templates/{template}", None),
        ("POST", f"/api/instances?template_id={template}", {"name": "Copie"}),
        ("GET", f"/api/instances/{instance}", None),
        ("PUT", f"/api/instances/{instance}", {"name": "Volé"}),
        ("DELETE", f"/api/instances/{instance}", None),
        ("GET", f"/api/instances/{instance}/activities", None),
        ("GET", f"/api/instances/{instance}/extractions", None),
        ("GET", f"/api/instances/{instance}/extractions/{extraction}/status", None),
        # The right extraction under an instance the caller owns.
        ("GET", f"/api/instances/{own_instance}/extractions/{extraction}/status", None),
        ("DELETE", f"/api/instances/{own_instance}/extractions/{extraction}", None),
        ("DELETE", f"/api/instances/{instance}/extractions/{extraction}", None),
        ("PUT", f"/api/extractions/{extraction}", {"status": "completed"}),
        ("GET", f"/api/files/{document['file_id']}", None),
        ("GET", f"/api/files/{upload}", None),
        ("GET", f"/api/instances/{instance}/api-keys", None),
        ("POST", f"/api/instances/{instance}/api-keys", {"key_name": "x", "scopes": ["read"]}),
        ("PUT", f"/api/instances/{instance}/api-keys/{key}", {"is_active": False}),
        ("DELETE", f"/api/instances/{instance}/api-keys/{key}", None),
        ("GET", f"/api/instances/{instance}/webhook", None),
        ("PUT", f"/api/instances/{instance}/webhook", {"url": "https://example.com/"}),
        ("DELETE", f"/api/instances/{instance}/webhook", None),
        ("POST", f"/api/instances/{instance}/webhook/test", None),
    ]
    for method, url, body in attempts:
        answer = stranger._call(method, url, json=body)
        assert answer.status_code == 404, f"{method} {url} answered {answer.status_code}"
    assert stranger.upload(instance, pdf).status_code == 404

    for url, name in [("/api/activities/recent", "activities"), ("/api/instances", "instances")]:
        ids = {row.get("instance_id", row["id"]) for row in stranger.get(url).json()[name]}
        assert ids == {own_instance}
    assert owner.get(f"/api/instances/{instance}").json()["name"] == "Factures"


def test_errors_do_not_leak_details(client, member, monkeypatch):
    def broken(*_):
        raise RuntimeError("password=hunter2")

    monkeypatch.setattr("app.services.workspaces.describe", broken)
    answer = member.get("/api/saas/me")
    assert answer.status_code == 500
    assert "hunter2" not in answer.text


def test_a_rejected_value_is_not_repeated_in_the_answer(member):
    instance = member.new_instance()["id"]
    answer = member.put(
        f"/api/instances/{instance}/webhook", json={"url": "https://e.com", "secret": "tooshort"}
    )
    assert answer.status_code == 422
    assert "tooshort" not in answer.text
