"""Background tasks. Start a worker with `celery -A app.worker worker`.

Tasks receive ids, never customer data: Redis then holds nothing worth stealing.
"""

import logging
import uuid

from celery import Celery, Task
from celery.exceptions import SoftTimeLimitExceeded
from kombu.exceptions import OperationalError

from app.config import settings
from app.errors import AppError, ExtractionError
from app.models import SessionLocal
from app.services import extractions, webhooks

logger = logging.getLogger(__name__)

UNEXPECTED = "Une erreur inattendue s'est produite pendant la lecture."
QUEUE_DOWN = "La file d'attente est indisponible. Renvoyez le document dans un instant."

celery_app = Celery("hesaflow", broker=settings.redis_url)
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    task_ignore_result=True,
    task_always_eager=settings.run_tasks_inline,
    # A task is acknowledged once done, so a worker that dies gives it back.
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    worker_prefetch_multiplier=1,
    task_soft_time_limit=300,
    task_time_limit=360,
    # Must exceed the longest task and retry delay, or Redis delivers it twice.
    broker_transport_options={"visibility_timeout": 3600},
    broker_connection_retry_on_startup=True,
)


def start_extraction(tenant_id: uuid.UUID, extraction_id: int) -> None:
    """Queues a document. If the queue is down, the extraction says so instead of waiting."""
    try:
        run_extraction.delay(str(tenant_id), extraction_id)
    except OperationalError:
        logger.exception("Could not queue extraction %s", extraction_id)
        with SessionLocal() as db:
            extractions.fail(db, tenant_id, extraction_id, QUEUE_DOWN)


@celery_app.task(bind=True, max_retries=3)
def run_extraction(self: Task, tenant_id: str, extraction_id: int) -> None:
    tenant = uuid.UUID(tenant_id)
    with SessionLocal() as db:
        extraction = db.scalar(
            extractions.owned(tenant).where(extractions.InstanceExtraction.id == extraction_id)
        )
        # Deleted, cancelled, or already done by a worker that died before saying so.
        if extraction is None or extraction.status != "processing":
            return
        try:
            extractions.process(db, extraction)
        except ExtractionError as error:
            if error.retryable and self.request.retries < self.max_retries:
                db.rollback()
                raise self.retry(countdown=30 * 2**self.request.retries) from error
            extractions.fail(db, tenant, extraction_id, error.message)
        except AppError as error:
            extractions.fail(db, tenant, extraction_id, error.message)
        except SoftTimeLimitExceeded:
            extractions.fail(db, tenant, extraction_id, "La lecture a pris trop de temps.")
        except Exception:
            logger.exception("Extraction %s failed", extraction_id)
            extractions.fail(db, tenant, extraction_id, UNEXPECTED)
    try:
        send_webhook.delay(tenant_id, extraction_id)
    except OperationalError:
        logger.exception("Could not queue the webhook of extraction %s", extraction_id)


@celery_app.task(bind=True, max_retries=5)
def send_webhook(self: Task, tenant_id: str, extraction_id: int) -> None:
    tenant = uuid.UUID(tenant_id)
    with SessionLocal() as db:
        extraction = db.scalar(
            extractions.owned(tenant).where(extractions.InstanceExtraction.id == extraction_id)
        )
        if extraction is None or extraction.status not in webhooks.EVENTS:
            return
        webhook = webhooks.find(db, tenant, extraction.instance_id)
        if webhook is None or not webhook.enabled:
            return
        delivery = webhooks.send(webhook, webhooks.payload_for(extraction))
    if delivery.delivered:
        return
    logger.warning("Webhook of extraction %s not delivered: %s", extraction_id, delivery.error)
    if delivery.retryable and self.request.retries < self.max_retries:
        # 1, 2, 4, 8 then 16 minutes.
        raise self.retry(countdown=60 * 2**self.request.retries)
