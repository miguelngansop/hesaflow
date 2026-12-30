import pytest
from sqlalchemy import select

from app.ai.schemas import FieldSuggestions, SuggestedField
from app.config import SYSTEM_TENANT_ID
from app.models import DocumentTemplate


@pytest.fixture
def system_template(db) -> int:
    return db.scalar(
        select(DocumentTemplate.id).where(
            DocumentTemplate.tenant_id == SYSTEM_TENANT_ID,
            DocumentTemplate.name == "Facture fournisseur",
        )
    )


def test_a_template_is_created_then_edited(member):
    template = member.new_template(name="Factures")
    assert [f["name"] for f in template["fields"]] == ["Fournisseur", "Total", "Note"]
    url = f"/api/templates/{template['id']}"

    renamed = member.put(url, json={"name": "Factures 2026"}).json()
    assert renamed["name"] == "Factures 2026"
    assert len(renamed["fields"]) == 3

    replaced = member.put(url, json={"fields": [{"name": "Date", "type": "date"}]}).json()
    assert [f["name"] for f in replaced["fields"]] == ["Date"]
    assert len(replaced["table_fields"]) == 2

    assert member.delete(url).status_code == 204
    assert member.get(url).status_code == 404


def test_system_templates_can_be_used_but_not_changed(member, system_template):
    url = f"/api/templates/{system_template}"
    assert member.get(url).json()["is_system"] is True
    assert member.put(url, json={"name": "À moi"}).status_code == 403
    assert member.delete(url).status_code == 403
    assert len(member.new_instance(system_template)["fields"]) == 9


def test_an_instance_does_not_follow_its_template(member):
    template = member.new_template()["id"]
    instance = member.new_instance(template)["id"]
    member.put(f"/api/templates/{template}", json={"fields": []})
    member.delete(f"/api/templates/{template}")
    assert len(member.get(f"/api/instances/{instance}").json()["fields"]) == 3


def test_names_are_unique(member, new_member):
    member.new_template(name="Contrat")
    twice = member.post("/api/templates", json={"name": "Contrat", "category": "Contrats"})
    assert twice.status_code == 409
    new_member().new_template(name="Contrat")

    fields = [{"name": "Total", "type": "number"}, {"name": "total", "type": "number"}]
    body = {"name": "Doublon", "category": "Autres", "fields": fields}
    assert member.post("/api/templates", json=body).status_code == 422


def test_search_treats_wildcards_as_text(member):
    member.new_template(name="Remise 50% client")
    member.new_template(name="Remise 500 client")
    names = [
        t["name"]
        for t in member.get("/api/templates", params={"search": "50%"}).json()["templates"]
    ]
    assert names == ["Remise 50% client"]


def test_categories(member, new_member):
    created = member.post("/api/templates/categories", json={"name": "Transport"})
    assert created.status_code == 201
    assert member.post("/api/templates/categories", json={"name": "transport"}).status_code == 409
    assert member.post("/api/templates/categories", json={"name": "Facturation"}).status_code == 409

    def search(who):
        found = who.get("/api/templates/categories/search", params={"q": "transp"}).json()
        return [c["name"] for c in found["categories"]]

    assert search(member) == ["Transport"]
    assert search(new_member()) == []
    member.new_template(category="Transport")
    assert search(member) == ["Transport"]


def test_trying_a_template_stores_nothing(member, model, pdf):
    template = member.new_template()["id"]
    answer = member.post(
        f"/api/templates/{template}/extract", files={"file": ("a.pdf", pdf)}
    ).json()
    assert answer["extracted_data"]["Fournisseur"] == "Papeterie"
    assert answer["table_data"] == [{"Description": None, "Montant": "10.00"}]
    assert member.get("/api/instances").json()["total"] == 0


def test_suggested_fields_are_added(member, model, pdf, system_template):
    template = member.new_template()["id"]
    file_id = member.post("/api/uploads", files={"file": ("a.pdf", pdf)}).json()["file_id"]
    model.answers = [
        FieldSuggestions(
            fields=[SuggestedField(name="Devise", type="text", description="Monnaie")],
            table_columns=[SuggestedField(name="Code", type="text", description="Article")],
            confidence=0.8,
            reasoning="Visible en haut.",
        )
    ]
    path = "suggest-fields-from-upload"
    answer = member.post(f"/api/templates/{template}/{path}", json={"file_id": file_id}).json()
    assert (answer["fields_count"], answer["table_fields_count"]) == (1, 1)
    saved = member.get(f"/api/templates/{template}").json()
    assert [f["name"] for f in saved["fields"]] == ["Fournisseur", "Total", "Note", "Devise"]
    assert [f["name"] for f in saved["table_fields"]] == ["Description", "Montant", "Code"]

    refused = member.post(f"/api/templates/{system_template}/{path}", json={"file_id": file_id})
    assert refused.status_code == 403
    for unknown in ("../../etc/passwd", "00000000-0000-4000-8000-000000000009"):
        body = {"file_id": unknown}
        assert member.post(f"/api/templates/{template}/{path}", json=body).status_code == 404
