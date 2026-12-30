"""Creates the demo workspace: `python -m app.demo.seed`.

Starts from scratch every time. The documents go through the same code as real ones; only
the dates are moved back afterwards, so that the activity feed looks like a few weeks of use.
"""

import shutil
import sys
from datetime import datetime, timedelta
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import make_url, select, update

from app.config import DEMO_TENANT_ID, DEMO_USER_EMAIL, DEMO_USER_ID, settings
from app.demo.reader import SAMPLES
from app.models import (
    DocumentTemplate,
    ExtractionInstance,
    InstanceActivity,
    InstanceExtraction,
    SessionLocal,
    Tenant,
    TenantMembership,
)
from app.models.database import engine
from app.models.mixins import utcnow
from app.schemas.instance import ExtractionUpdate, InstanceCreate
from app.schemas.template import FieldIn, TableFieldIn, TemplateCreate
from app.services import extractions, instances, templates
from app.worker import start_extraction

BACKEND = Path(__file__).parents[2]


def reset() -> None:
    url = make_url(settings.database_url)
    if not settings.demo_mode or url.get_backend_name() != "sqlite" or not url.database:
        sys.exit("The demo data is only written to a SQLite database, with DEMO_MODE=true.")
    engine.dispose()
    Path(url.database).unlink(missing_ok=True)
    shutil.rmtree(settings.local_storage_dir / str(DEMO_TENANT_ID), ignore_errors=True)
    command.upgrade(Config(BACKEND / "alembic.ini"), "head")


def seed() -> None:
    with SessionLocal() as db:
        db.add(Tenant(id=DEMO_TENANT_ID, name="Atelier Boréal", slug="atelier-boreal", plan="pro"))
        db.flush()
        db.add(TenantMembership(user_id=DEMO_USER_ID, tenant_id=DEMO_TENANT_ID))
        db.commit()

        ids = dict(db.execute(select(DocumentTemplate.name, DocumentTemplate.id)).all())
        templates.create(
            db,
            DEMO_TENANT_ID,
            DEMO_USER_EMAIL,
            TemplateCreate(
                name="Facture de transport",
                description="Factures des transporteurs, une ligne par trajet",
                category="Transport",
                icon_name="Truck",
                tags=["transport"],
                fields=[
                    FieldIn(name="Fournisseur", type="text", required=True),
                    FieldIn(name="Numéro de facture", type="text", required=True),
                    FieldIn(name="Date de facture", type="date", required=True),
                    FieldIn(name="Total à payer", type="currency", required=True),
                ],
                table_fields=[
                    TableFieldIn(name="Description", type="text", width=260),
                    TableFieldIn(name="Montant", type="currency", width=120),
                ],
            ),
        )
        suppliers = instances.create(
            db,
            DEMO_TENANT_ID,
            DEMO_USER_EMAIL,
            ids["Facture fournisseur"],
            InstanceCreate(
                name="Fournisseurs 2026",
                description="Factures à saisir avant la fin du mois",
                tags=["comptabilité"],
            ),
        )
        expenses = instances.create(
            db,
            DEMO_TENANT_ID,
            DEMO_USER_EMAIL,
            ids["Reçu de dépense"],
            InstanceCreate(name="Notes de frais", description="Reçus de l'équipe des ventes"),
        )
        send(db, suppliers, "papeterie-du-fleuve-F-20418.pdf", days_ago=16, approve=True)
        send(db, suppliers, "larkmoor-freight-INV-5520.pdf", days_ago=9, approve=True)
        send(db, suppliers, "nordika-emballages-NE-7731.pdf", days_ago=5)
        send(db, suppliers, None, days_ago=3)
        send(db, suppliers, "imprimerie-du-cap-rouge-IC-9034.pdf", days_ago=1)
        send(db, expenses, "recu-cafe-du-belvedere.jpg", days_ago=2)
        age_setup(db, days=21)


def send(
    db, instance: ExtractionInstance, sample: str | None, days_ago: int, approve: bool = False
) -> None:
    """Uploads a sample and waits for its reading. `None` sends a damaged PDF."""
    content = (SAMPLES / sample).read_bytes() if sample else b"%PDF-1.7 cut off"
    extraction = extractions.receive(
        db, instance, DEMO_USER_EMAIL, content, sample or "facture-numerisee-047.pdf", "manual"
    )
    extraction_id = extraction.id
    db.commit()
    start_extraction(DEMO_TENANT_ID, extraction_id)
    if approve:
        db.expire_all()
        read = extractions.get(db, DEMO_TENANT_ID, extraction_id)
        scores = read.confidence_scores or {}
        review = {
            name: {"isValid": True, "isEdited": False, "confidence": scores.get(name)}
            for name in read.extracted_data or {}
            if name != "table_data"
        }
        extractions.correct(
            db,
            DEMO_TENANT_ID,
            extraction_id,
            DEMO_USER_EMAIL,
            ExtractionUpdate(validation_result=review),
        )

    received = utcnow() - timedelta(days=days_ago, hours=days_ago % 5, minutes=days_ago * 7 % 60)
    db.execute(
        update(InstanceExtraction)
        .where(InstanceExtraction.id == extraction_id)
        .values(
            created_at=received,
            started_at=received + timedelta(seconds=2),
            completed_at=received + timedelta(seconds=14),
            updated_at=received + timedelta(seconds=14),
        )
    )
    steps = {"document_uploaded": 0, "extraction_updated": 4000}
    move_activities(db, InstanceActivity.extraction_id == extraction_id, received, steps)


def age_setup(db, days: int) -> None:
    start = utcnow() - timedelta(days=days)
    for model in (ExtractionInstance, DocumentTemplate):
        db.execute(update(model).values(created_at=start, updated_at=start))
    move_activities(db, InstanceActivity.activity_type == "instance_created", start, {})


def move_activities(db, condition, start: datetime, steps: dict[str, int]) -> None:
    for activity in db.scalars(select(InstanceActivity).where(condition)):
        activity.created_at = start + timedelta(seconds=steps.get(activity.activity_type, 14))
    db.commit()


if __name__ == "__main__":
    reset()
    seed()
    print("Demo ready. Start the API with: uvicorn app.main:app")
