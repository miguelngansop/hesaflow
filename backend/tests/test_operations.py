"""Settings, limits, storage, demo and the public form."""

import json
import uuid

import httpx
import pytest
import redis
from pydantic import ValidationError

from app import rate_limit
from app.ai.reader import read_document, suggest_fields
from app.ai.schemas import FieldSpec, TemplateSpec
from app.config import Settings, settings
from app.demo.reader import SAMPLES
from app.errors import ExtractionError, NotFound, ServiceUnavailable, TooManyRequests
from app.storage import LocalStorage, SupabaseStorage, path_for

PRODUCTION = {
    "debug": False,
    "demo_mode": False,
    "database_url": "postgresql://db/app",
    "supabase_url": "https://project.supabase.co",
    "supabase_service_role_key": "key",
}


def test_production_does_not_start_half_configured():
    assert Settings(_env_file=None, **PRODUCTION)
    for name in ("database_url", "supabase_url", "supabase_service_role_key"):
        with pytest.raises(ValidationError, match=name.upper()):
            Settings(_env_file=None, **PRODUCTION | {name: ""})


def test_the_demo_cannot_open_a_production_server():
    with pytest.raises(ValidationError, match="authentication off"):
        Settings(_env_file=None, **PRODUCTION | {"demo_mode": True})


class FakeRedis:
    def __init__(self, fails: bool = False) -> None:
        self.counts, self.fails = {}, fails

    def pipeline(self):
        return self

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return None

    def incr(self, key):
        self.counts[key] = self.counts.get(key, 0) + 1
        self.last = self.counts[key]
        return self

    def expire(self, *_):
        return self

    def execute(self):
        if self.fails:
            raise redis.ConnectionError
        return [self.last, True]


def test_requests_past_the_limit_are_refused(monkeypatch):
    monkeypatch.setattr(settings, "rate_limit_enabled", True)
    monkeypatch.setattr(rate_limit.time, "time", lambda: 1_000_000)
    server = FakeRedis()
    monkeypatch.setattr(rate_limit, "_client", lambda: server)
    for _ in range(3):
        rate_limit.check("ai", "alice", 3)
    rate_limit.check("ai", "bob", 3)
    with pytest.raises(TooManyRequests):
        rate_limit.check("ai", "alice", 3)
    monkeypatch.setattr(rate_limit.time, "time", lambda: 1_000_060)
    rate_limit.check("ai", "alice", 3)


def test_the_service_survives_without_redis(monkeypatch):
    monkeypatch.setattr(settings, "rate_limit_enabled", True)
    monkeypatch.setattr(rate_limit, "_client", lambda: FakeRedis(fails=True))
    rate_limit.check("ai", "alice", 0)


def test_storage_paths_only_hold_ids():
    tenant, file_id = uuid.uuid4(), uuid.uuid4()
    assert path_for(tenant, "documents", str(file_id)) == f"{tenant}/documents/{file_id}"
    with pytest.raises(ValueError):
        path_for(tenant, "documents", "../../secret")


def supabase(answer: httpx.Response | Exception) -> tuple[SupabaseStorage, list[httpx.Request]]:
    requests = []

    def serve(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        if isinstance(answer, Exception):
            raise answer
        return answer

    storage = SupabaseStorage("https://project.supabase.co", "service-key", "documents")
    storage._client = httpx.Client(
        base_url=storage._client.base_url,
        headers=storage._client.headers,
        transport=httpx.MockTransport(serve),
    )
    return storage, requests


def test_supabase_storage():
    storage, requests = supabase(httpx.Response(200, content=b"data"))
    storage.save("t/documents/f", b"data", "application/pdf")
    assert storage.read("t/documents/f") == b"data"
    storage.delete("t/documents/f")
    url = "https://project.supabase.co/storage/v1/object/documents/t/documents/f"
    assert [(r.method, str(r.url)) for r in requests] == [
        ("POST", url),
        ("GET", url),
        ("DELETE", url),
    ]
    assert requests[0].headers["Content-Type"] == "application/pdf"
    assert requests[0].headers["Authorization"] == "Bearer service-key"


@pytest.mark.parametrize(
    ("answer", "error"),
    [
        (httpx.Response(400, json={"error": "not_found"}), NotFound),
        (httpx.Response(404), NotFound),
        (httpx.Response(403), ServiceUnavailable),
        (httpx.Response(500), ServiceUnavailable),
        (httpx.ConnectError("down"), ServiceUnavailable),
    ],
)
def test_supabase_storage_errors(answer, error):
    with pytest.raises(error):
        supabase(answer)[0].read("t/documents/f")


def test_local_storage(tmp_path):
    storage = LocalStorage(tmp_path)
    storage.save("t/uploads/f", b"data", "application/pdf")
    assert storage.read("t/uploads/f") == b"data"
    storage.delete("t/uploads/f")
    storage.delete("t/uploads/f")
    with pytest.raises(NotFound):
        storage.read("t/uploads/f")


@pytest.fixture
def demo(monkeypatch):
    monkeypatch.setattr(settings, "demo_mode", True)


READINGS = json.loads((SAMPLES / "readings.json").read_text())


@pytest.mark.parametrize("name", READINGS)
def test_every_sample_can_be_read(demo, name):
    prepared = READINGS[name]["DocumentReading"]
    spec = TemplateSpec(
        "Démo",
        [FieldSpec(field["name"], "text") for field in prepared["fields"]],
        [FieldSpec(cell["column"], "text") for cell in prepared["rows"][0]["cells"]],
    )
    result = read_document((SAMPLES / name).read_bytes(), spec)
    assert result.provider == "demo"
    assert all(result.extracted_data.values())
    assert set(result.field_locations) == set(result.extracted_data)
    assert len(result.table_data) == len(prepared["rows"])
    assert all(result.table_row_locations)
    amounts = [float(row["Montant"]) for row in result.table_data]
    assert sum(amounts) == pytest.approx(float(result.extracted_data["Sous-total"]))
    assert suggest_fields((SAMPLES / name).read_bytes(), spec, None).table_columns == []


def test_the_demo_does_not_invent_a_reading(demo, pdf):
    with pytest.raises(ExtractionError, match="documents d'exemple"):
        read_document(pdf, TemplateSpec("Démo", [FieldSpec("Total", "text")], []))


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


FORM = {
    "name": "Alex Martin",
    "company": "Atelier Boréal",
    "email": "alex@example.com",
    "volume": "50 à 200",
    "system": "Acomba",
}


@pytest.fixture
def outbox(monkeypatch):
    sent = []
    for name, value in {
        "smtp_host": "smtp.example.com",
        "smtp_username": "bot@example.com",
        "smtp_password": "x",
        "demo_notify_email": "team@example.com",
    }.items():
        monkeypatch.setattr(settings, name, value)
    monkeypatch.setattr("app.services.email.send", lambda **message: sent.append(message))
    return sent


def test_a_demo_request_notifies_the_team_and_the_visitor(client, outbox):
    answer = client.post("/api/demo-requests", json=FORM | {"language": "en", "name": "{email}"})
    assert answer.json() == {"success": True, "ack_sent": True}
    team, visitor = outbox
    assert (team["to"], team["reply_to"]) == ("team@example.com", "alex@example.com")
    assert visitor["to"] == "alex@example.com"
    assert visitor["body"].startswith("Hi {email},")


def test_a_demo_request_that_cannot_be_sent_says_so(client, outbox, monkeypatch):
    def refuse(**_):
        raise OSError

    monkeypatch.setattr("app.services.email.send", refuse)
    assert client.post("/api/demo-requests", json=FORM).status_code == 503
    monkeypatch.setattr(settings, "smtp_host", "")
    assert client.post("/api/demo-requests", json=FORM).status_code == 503


@pytest.mark.parametrize(
    "change", [{"company": "A\nBcc: b@c.d"}, {"email": "a b@c.d"}, {"name": ""}]
)
def test_a_demo_request_is_checked(client, outbox, change):
    assert client.post("/api/demo-requests", json=FORM | change).status_code == 422
    assert outbox == []
