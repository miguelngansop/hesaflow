"""Emails sent after the "book a demo" form."""

from typing import Protocol

from app.config import settings
from app.services import email


class Request(Protocol):
    name: str
    company: str
    email: str
    phone: str
    volume: str
    doc_types: list[str]
    channel: str
    system: str
    team: str
    notes: str
    language: str


ACKNOWLEDGEMENTS = {
    "fr": (
        "Votre demande de démo Hesaflow est bien reçue",
        """Bonjour {name},

Merci pour votre demande de démo. Voici ce que nous avons noté :

  - Entreprise : {company}
  - Documents par mois : {volume}
  - Système comptable : {system}

La suite :

  1. Nous revenons vers vous d'ici un jour ouvrable pour convenir d'un moment.
  2. La démo dure 30 minutes et se fait sur vos propres documents.
  3. Si vous le pouvez, préparez quelques factures en PDF, anonymisées si vous préférez.

À bientôt,
L'équipe Hesaflow""",
    ),
    "en": (
        "We received your Hesaflow demo request",
        """Hi {name},

Thanks for your demo request. Here is what we noted:

  - Company: {company}
  - Documents per month: {volume}
  - Accounting system: {system}

Next steps:

  1. We will get back to you within one business day to find a time.
  2. The demo takes 30 minutes and runs on your own documents.
  3. If you can, set aside a few invoices as PDF files, anonymized if you prefer.

Talk soon,
The Hesaflow team""",
    ),
}


def notify(request: Request) -> None:
    body = f"""Nouvelle demande de démo

Nom : {request.name}
Entreprise : {request.company}
Courriel : {request.email}
Téléphone : {request.phone or "-"}

Documents par mois : {request.volume}
Types de documents : {", ".join(request.doc_types) or "-"}
Canal de réception : {request.channel or "-"}
Système comptable : {request.system}
Personnes impliquées : {request.team or "-"}

Processus et irritants :
{request.notes or "-"}"""
    email.send(
        to=settings.demo_notify_email,
        subject=f"Demande de démo : {request.company} ({request.volume})",
        body=body,
        reply_to=request.email,
    )


def acknowledge(request: Request) -> None:
    subject, body = ACKNOWLEDGEMENTS[request.language]
    email.send(
        to=request.email,
        subject=subject,
        # Plain replacements: the visitor's text must not be read as a format string.
        body=body.replace("{name}", request.name)
        .replace("{company}", request.company)
        .replace("{volume}", request.volume)
        .replace("{system}", request.system),
        reply_to=settings.demo_notify_email,
    )
