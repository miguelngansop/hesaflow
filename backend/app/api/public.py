"""The only routes that accept an anonymous call. A test keeps this list closed."""

import logging
import smtplib
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Header, Request
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import text

from app.api import limit_address
from app.auth import Db
from app.config import settings
from app.errors import ServiceUnavailable
from app.services import billing, demo_requests, email

logger = logging.getLogger(__name__)
router = APIRouter(tags=["public"])

# One line only: these values end up in the subject of an email.
Line = Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^[^\r\n]*$")]
Email = Annotated[str, StringConstraints(max_length=320, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]


class DemoRequest(BaseModel):
    name: Line = Field(min_length=1, max_length=200)
    company: Line = Field(min_length=1, max_length=200)
    email: Email
    phone: Line = Field("", max_length=50)
    volume: Line = Field(min_length=1, max_length=100)
    doc_types: list[Line] = Field(default_factory=list, max_length=12)
    channel: Line = Field("", max_length=100)
    system: Line = Field(min_length=1, max_length=100)
    team: Line = Field("", max_length=100)
    notes: str = Field("", max_length=4000)
    language: Literal["fr", "en"] = "fr"


@router.get("/health")
def health(db: Db):
    """Used by the host to decide whether to send traffic here."""
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


@router.post("/api/demo-requests", dependencies=[Depends(limit_address("demo", 5))])
def create_demo_request(data: DemoRequest):
    """Notifies the team, then thanks the visitor. Only the first message must succeed."""
    if not email.is_configured() or not settings.demo_notify_email:
        # The form then offers to write an email, so the request is not lost.
        raise ServiceUnavailable("L'envoi de courriels n'est pas configuré.")
    try:
        demo_requests.notify(data)
    except (OSError, smtplib.SMTPException) as error:
        logger.error("Demo request not sent: %s", type(error).__name__)
        raise ServiceUnavailable("Votre demande n'a pas pu être envoyée.") from error
    try:
        demo_requests.acknowledge(data)
    except (OSError, smtplib.SMTPException) as error:
        logger.warning("Acknowledgement not sent: %s", type(error).__name__)
        return {"success": True, "ack_sent": False}
    return {"success": True, "ack_sent": True}


async def _raw_body(request: Request) -> bytes:
    return await request.body()


@router.post("/api/stripe/webhook")
def stripe_webhook(
    # The exact bytes: the signature does not survive a JSON round trip.
    body: Annotated[bytes, Depends(_raw_body)],
    db: Db,
    stripe_signature: Annotated[str | None, Header()] = None,
):
    """Called by Stripe, authenticated by the signature of the body."""
    billing.handle_event(db, billing.read_event(body, stripe_signature))
    return {"received": True}
