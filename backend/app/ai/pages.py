"""Turns a document into page images sized for a vision model."""

import io
import math
from dataclasses import dataclass

import pymupdf
from PIL import Image, ImageOps

from app.errors import InvalidRequest

PDF = "application/pdf"
SIGNATURES = {b"%PDF-": PDF, b"\x89PNG\r\n\x1a\n": "image/png", b"\xff\xd8\xff": "image/jpeg"}

# Invoices rarely go past a few pages, and every page is billed.
MAX_PAGES = 10
MAX_IMAGE_PIXELS = 50_000_000

# Largest image Claude reads without shrinking it. Staying under these limits keeps
# the coordinates it returns aligned with the image we sent.
MAX_EDGE = 2576
MAX_VISUAL_TOKENS = 4784
PATCH = 28


@dataclass(frozen=True)
class Page:
    png: bytes
    width: int
    height: int


def detect_type(content: bytes) -> str:
    """MIME type from the first bytes. The name and header sent by the client can lie."""
    for signature, mime_type in SIGNATURES.items():
        if content.startswith(signature):
            return mime_type
    raise InvalidRequest("Type de fichier non supporté. Utilisez PDF, JPG ou PNG.")


def fit(width: float, height: float) -> tuple[int, int]:
    """Largest size, same proportions, within the model's limits."""
    scale = min(1.0, MAX_EDGE / max(width, height))
    while True:
        w, h = max(1, int(width * scale)), max(1, int(height * scale))
        if math.ceil(w / PATCH) * math.ceil(h / PATCH) <= MAX_VISUAL_TOKENS:
            return w, h
        scale *= 0.99


def render(content: bytes) -> tuple[list[Page], int]:
    """Images of the first pages, and the total number of pages."""
    if detect_type(content) == PDF:
        return _render_pdf(content)
    return [_render_image(content)], 1


def _render_pdf(content: bytes) -> tuple[list[Page], int]:
    try:
        with pymupdf.open(stream=content, filetype="pdf") as document:
            if document.needs_pass:
                raise InvalidRequest("Ce PDF est protégé par un mot de passe.")
            if document.page_count == 0:
                raise InvalidRequest("Ce PDF ne contient aucune page.")
            pages = []
            for index in range(min(document.page_count, MAX_PAGES)):
                page = document[index]
                # 3x is about 216 dpi: enough for small print.
                width, height = fit(page.rect.width * 3, page.rect.height * 3)
                zoom = min(width / page.rect.width, height / page.rect.height)
                pixmap = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False)
                pages.append(Page(pixmap.tobytes("png"), pixmap.width, pixmap.height))
            return pages, document.page_count
    except (pymupdf.FileDataError, pymupdf.EmptyFileError) as error:
        raise InvalidRequest("Ce PDF est illisible ou endommagé.") from error


def _render_image(content: bytes) -> Page:
    try:
        with Image.open(io.BytesIO(content), formats=("PNG", "JPEG")) as image:
            if image.width * image.height > MAX_IMAGE_PIXELS:
                raise InvalidRequest("Cette image est trop grande.")
            # Phones store the rotation next to the pixels: apply it first.
            upright = ImageOps.exif_transpose(image).convert("RGB")
    except (OSError, Image.DecompressionBombError) as error:
        raise InvalidRequest("Cette image est illisible ou endommagée.") from error
    upright = upright.resize(fit(upright.width, upright.height), Image.Resampling.LANCZOS)
    buffer = io.BytesIO()
    upright.save(buffer, "PNG")
    return Page(buffer.getvalue(), upright.width, upright.height)
