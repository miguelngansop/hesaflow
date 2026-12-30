"""Plain text email over SMTP."""

import smtplib
from email.message import EmailMessage

from app.config import settings


def is_configured() -> bool:
    return bool(settings.smtp_host and settings.smtp_username and settings.smtp_password)


def send(to: str, subject: str, body: str, reply_to: str | None = None) -> None:
    """Raises `OSError` or `smtplib.SMTPException` when the message does not leave."""
    message = EmailMessage()
    message["From"] = settings.smtp_username
    message["To"] = to
    message["Subject"] = subject
    if reply_to:
        message["Reply-To"] = reply_to
    message.set_content(body)

    # Port 587 starts in clear and upgrades (STARTTLS); port 465 is encrypted from the start.
    transport = smtplib.SMTP if settings.smtp_use_tls else smtplib.SMTP_SSL
    with transport(settings.smtp_host, settings.smtp_port, timeout=15) as server:
        if settings.smtp_use_tls:
            server.starttls()
        server.login(settings.smtp_username, settings.smtp_password)
        server.send_message(message)
