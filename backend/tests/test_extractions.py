"""The life of a document, through the API."""

import pytest
from conftest import reading
from kombu.exceptions import OperationalError

from app import worker
from app.config import settings
from app.errors import ExtractionError
from app.models import InstanceExtraction, SessionLocal
from app.storage import get_storage, path_for


@pytest.fixture
def instance(member) -> int:
    return member.new_instance()["id"]


def status_of(member, instance: int, sent) -> dict:
    assert sent.status_code == 202, sent.text
    extraction = sent.json()["extraction_id"]
    return member.get(f"/api/instances/{instance}/extractions/{extraction}/status").json()


def test_a_document_is_received_then_read(member, instance, model, pdf):
    sent = member.upload(instance, pdf, "../../étrange/facture.pdf")
    assert sent.json()["status"] == "processing"
    done = status_of(member, instance, sent)
    assert done["status"] == "completed"
    assert done["filename"] == "facture.pdf"
    assert done["file_type"] == "application/pdf"
    assert done["extracted_data"] == {
        "Fournisseur": "Papeterie",
        "Total": "10.00",
        "Note": None,
        "table_data": [{"Description": None, "Montant": "10.00"}],
    }
    assert done["confidence_scores"] == {"Fournisseur": 0.9, "Total": 0.9}
    assert done["extraction_metadata"]["confidence_score"] == 0.9
    assert done["started_at"] <= done["completed_at"]
    assert member.get(f"/api/files/{done['file_id']}").content == pdf

    listed = member.get(f"/api/instances/{instance}").json()
    assert listed["extraction_count"] == 1
    activities = member.get(f"/api/instances/{instance}/activities").json()["activities"]
    assert [a["activity_type"] for a in activities] == [
        "extraction_completed",
        "document_uploaded",
        "instance_created",
    ]


def test_a_missing_required_field_asks_for_a_check(member, instance, model, pdf):
    model.answers = [reading(Fournisseur="Papeterie", Total=None)]
    done = status_of(member, instance, member.upload(instance, pdf))
    assert done["status"] == "invalid"
    assert done["extraction_metadata"]["missing_fields"] == ["Total"]


def test_a_passing_failure_is_retried(member, instance, model, pdf):
    busy = ExtractionError("Occupé", retryable=True)
    model.answers = [busy, busy, reading(Fournisseur="Papeterie", Total="10")]
    done = status_of(member, instance, member.upload(instance, pdf))
    assert done["status"] == "completed"
    assert len(model.calls) == 3


@pytest.mark.parametrize(
    ("failure", "calls", "message"),
    [
        (ExtractionError("Illisible"), 1, "Illisible"),
        (ExtractionError("Occupé", retryable=True), 4, "Occupé"),
        (RuntimeError("secret detail"), 1, worker.UNEXPECTED),
    ],
    ids=["final", "gives up", "unexpected"],
)
def test_a_failure_is_shown_to_the_user(member, instance, model, pdf, failure, calls, message):
    model.answers = [failure]
    done = status_of(member, instance, member.upload(instance, pdf))
    assert (done["status"], done["extraction_metadata"]) == ("error", {"error": message})
    assert done["extracted_data"] is None
    assert len(model.calls) == calls


def test_a_queue_that_is_down_does_not_leave_a_document_waiting(
    member, instance, model, pdf, monkeypatch
):
    def down(*_):
        raise OperationalError("no broker")

    monkeypatch.setattr(worker.run_extraction, "delay", down)
    done = status_of(member, instance, member.upload(instance, pdf))
    assert (done["status"], done["extraction_metadata"]["error"]) == ("error", worker.QUEUE_DOWN)


def test_a_result_that_comes_after_a_cancellation_is_dropped(member, instance, model, pdf):
    def cancelled_meanwhile():
        with SessionLocal() as db:
            extraction = db.query(InstanceExtraction).filter_by(instance_id=instance).one()
            extraction.status = "cancelled"
            db.commit()
        return reading(Fournisseur="Trop tard", Total="1")

    model.answers = [cancelled_meanwhile]
    done = status_of(member, instance, member.upload(instance, pdf))
    assert (done["status"], done["extracted_data"]) == ("cancelled", None)


def test_a_task_delivered_twice_reads_once(member, instance, model, pdf):
    sent = member.upload(instance, pdf).json()
    worker.run_extraction(str(member.tenant_id), sent["extraction_id"])
    assert len(model.calls) == 1


@pytest.mark.parametrize(
    ("content", "message"),
    [
        (b"", "vide"),
        (b"MZ executable", "non supporté"),
        (b"%PDF-" + b"0" * settings.max_file_size, "volumineux"),
    ],
    ids=["empty", "wrong type", "too big"],
)
def test_a_bad_file_is_refused_at_once(member, instance, model, content, message):
    answer = member.upload(instance, content, "facture.pdf")
    assert answer.status_code == 400
    assert message in answer.json()["message"]
    assert member.get(f"/api/instances/{instance}").json()["extraction_count"] == 0


def test_corrections_are_saved(member, instance, model, pdf):
    done = status_of(member, instance, member.upload(instance, pdf))
    data = done["extracted_data"] | {"Total": "12.00"}
    review = {"Total": {"isValid": True, "isEdited": True, "confidence": 0.9}}
    answer = member.put(
        f"/api/extractions/{done['id']}",
        json={
            "extracted_data": data,
            "validation_result": review,
            "file_id": "x",
            "tenant_id": "y",
        },
    ).json()
    assert answer["extracted_data"]["Total"] == "12.00"
    assert answer["validation_result"] == review
    assert answer["file_id"] == done["file_id"]
    # What the model said about its own reading does not change.
    assert answer["confidence_scores"] == done["confidence_scores"]


def test_deleting_removes_the_file_too(member, instance, model, pdf):
    done = status_of(member, instance, member.upload(instance, pdf))
    url = f"/api/instances/{instance}/extractions/{done['id']}"
    assert member.delete(url).status_code == 204
    assert member.get(f"{url}/status").status_code == 404
    assert member.get(f"/api/files/{done['file_id']}").status_code == 404


def test_deleting_an_instance_removes_everything(member, instance, model, pdf, db):
    done = status_of(member, instance, member.upload(instance, pdf))
    path = path_for(member.tenant_id, "documents", done["file_id"])
    assert get_storage().read(path)
    assert member.delete(f"/api/instances/{instance}").status_code == 204
    assert db.get(InstanceExtraction, done["id"]) is None
    assert member.get(f"/api/files/{done['file_id']}").status_code == 404


def test_pages_of_extractions(member, instance, model, pdf):
    for number in range(3):
        member.upload(instance, pdf, f"{number}.pdf")
    url = f"/api/instances/{instance}/extractions"
    first = member.get(url, params={"per_page": 2}).json()
    assert (first["total"], first["total_pages"]) == (3, 2)
    assert [e["filename"] for e in first["extractions"]] == ["2.pdf", "1.pdf"]
    last = member.get(url, params={"per_page": 2, "page": 2}).json()
    assert [e["filename"] for e in last["extractions"]] == ["0.pdf"]
    assert member.get(url, params={"status": "error"}).json()["total"] == 0
