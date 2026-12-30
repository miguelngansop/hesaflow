"""Tests run against the real application, a migrated database and local files.

Only the outside world is replaced: the vision model, Stripe, SMTP and webhook receivers.
SQLite is used by default; set TEST_DATABASE_URL to run the same tests on Postgres.
"""

import os
import tempfile
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

WORKDIR = Path(tempfile.mkdtemp(prefix="hesaflow-tests-"))
JWT_SECRET = "test-secret-long-enough-for-hs256-signatures"

# Set before the application is imported: it reads its settings once.
os.environ.update(
    DEBUG="true",
    DEMO_MODE="false",
    DATABASE_URL=os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{WORKDIR}/test.db",
    STORAGE_BACKEND="local",
    LOCAL_STORAGE_DIR=str(WORKDIR / "files"),
    RUN_TASKS_INLINE="true",
    RATE_LIMIT_ENABLED="false",
    SUPABASE_JWT_SECRET=JWT_SECRET,
    STRIPE_SECRET_KEY="sk_test_unused",
    STRIPE_WEBHOOK_SECRET="whsec_test",
    STRIPE_PRICE_PRO="price_pro",
    STRIPE_PRICE_ENTERPRISE="price_enterprise",
    ANTHROPIC_API_KEY="",
    OPENAI_API_KEY="",
)

import jwt
import pymupdf
import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.ai.schemas import Cell, DocumentReading, FieldReading, RowReading
from app.main import app
from app.models import SessionLocal

BACKEND = Path(__file__).parents[1]


@pytest.fixture(scope="session", autouse=True)
def _schema() -> None:
    command.upgrade(Config(BACKEND / "alembic.ini"), "head")


@pytest.fixture
def client() -> TestClient:
    # Like a real server: an unexpected error becomes a 500 response.
    return TestClient(app, raise_server_exceptions=False)


@pytest.fixture
def db():
    with SessionLocal() as session:
        yield session


def make_token(user_id: uuid.UUID | str, secret: str = JWT_SECRET, **claims) -> str:
    now = int(time.time())
    payload = {"sub": str(user_id), "aud": "authenticated", "iat": now, "exp": now + 600}
    payload |= claims
    return jwt.encode({k: v for k, v in payload.items() if v is not None}, secret, "HS256")


class Member:
    """A signed-in user with a workspace, and shortcuts to the API."""

    def __init__(self, client: TestClient, company: str) -> None:
        self.user_id = uuid.uuid4()
        self.headers = {"Authorization": f"Bearer {make_token(self.user_id)}"}
        self._client = client
        answer = self.post("/api/saas/signup", json={"company_name": company})
        self.tenant_id = uuid.UUID(answer.json()["tenant"]["id"])

    def _call(self, method: str, url: str, **options):
        return self._client.request(method, url, headers=self.headers, **options)

    def get(self, url: str, **options):
        return self._call("GET", url, **options)

    def post(self, url: str, **options):
        return self._call("POST", url, **options)

    def put(self, url: str, **options):
        return self._call("PUT", url, **options)

    def delete(self, url: str, **options):
        return self._call("DELETE", url, **options)

    def new_template(self, **changes) -> dict:
        body = {
            "name": f"Modèle {uuid.uuid4().hex[:8]}",
            "category": "Facturation",
            "fields": [
                {"name": "Fournisseur", "type": "text", "required": True},
                {"name": "Total", "type": "currency", "required": True},
                {"name": "Note", "type": "text"},
            ],
            "table_fields": [
                {"name": "Description", "type": "text"},
                {"name": "Montant", "type": "currency"},
            ],
        }
        answer = self.post("/api/templates", json=body | changes)
        assert answer.status_code == 201, answer.text
        return answer.json()

    def new_instance(self, template_id: int | None = None, name: str = "Factures") -> dict:
        template_id = template_id or self.new_template()["id"]
        answer = self.post(f"/api/instances?template_id={template_id}", json={"name": name})
        assert answer.status_code == 201, answer.text
        return answer.json()

    def upload(self, instance_id: int, content: bytes, name: str = "facture.pdf"):
        return self.post(f"/api/instances/{instance_id}/upload", files={"file": (name, content)})


@pytest.fixture
def new_member(client) -> Callable[..., Member]:
    return lambda company="Atelier Test": Member(client, company)


@pytest.fixture
def member(new_member) -> Member:
    return new_member()


def make_pdf(pages: int = 1) -> bytes:
    document = pymupdf.open()
    for number in range(pages):
        document.new_page(width=612, height=792).insert_text((72, 72), f"Page {number + 1}")
    return document.tobytes()


@pytest.fixture
def pdf() -> bytes:
    return make_pdf()


@dataclass
class FakeProvider:
    """Answers with `answers` in order, then repeats the last one. Errors are raised."""

    answers: list = field(default_factory=list)
    calls: list[dict] = field(default_factory=list)
    name: str = "fake"
    model: str = "fake-model"

    def ask(self, system, prompt, pages, answer):
        self.calls.append({"system": system, "prompt": prompt, "pages": pages, "answer": answer})
        result = self.answers.pop(0) if len(self.answers) > 1 else self.answers[0]
        if callable(result):
            result = result()
        if isinstance(result, Exception):
            raise result
        return result


def reading(**values: str | None) -> DocumentReading:
    return DocumentReading(
        fields=[
            FieldReading(name=name, value=value, confidence=0.9, box=None)
            for name, value in values.items()
        ],
        rows=[RowReading(cells=[Cell(column="Montant", value="10.00")], box=None)],
    )


@pytest.fixture
def model(monkeypatch) -> FakeProvider:
    """The vision model. Reads everything unless the test says otherwise."""
    provider = FakeProvider([reading(Fournisseur="Papeterie", Total="10.00", Note=None)])
    monkeypatch.setattr("app.ai.reader.get_provider", lambda: provider)
    return provider
