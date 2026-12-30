"""From a file to page images, and from the model's answer to a checked result."""

import io

import pytest
from conftest import make_pdf
from PIL import Image

from app.ai import prompts
from app.ai.pages import MAX_EDGE, MAX_PAGES, MAX_VISUAL_TOKENS, Page, detect_type, fit, render
from app.ai.reader import build_result, read_document, suggest_fields
from app.ai.schemas import (
    Box,
    Cell,
    DocumentReading,
    FieldReading,
    FieldSpec,
    FieldSuggestions,
    RowReading,
    SuggestedField,
    TemplateSpec,
)
from app.errors import InvalidRequest

PAGES = [Page(b"", 1000, 2000), Page(b"", 500, 500)]
SPEC = TemplateSpec(
    "Facture",
    fields=[FieldSpec("Fournisseur", "text", required=True), FieldSpec("Total", "currency")],
    columns=[FieldSpec("Description", "text"), FieldSpec("Montant", "currency")],
)


def result_of(fields=(), rows=(), spec=SPEC):
    reading = DocumentReading(fields=list(fields), rows=list(rows))
    return build_result(reading, spec, PAGES, 2, "fake", "fake-model")


def value(name, text, confidence=None, box=None):
    return FieldReading(name=name, value=text, confidence=confidence, box=box)


def test_locations_become_thousandths_of_the_page():
    box = Box(page=1, left=100, top=200, right=300, bottom=240)
    result = result_of([value("Fournisseur", "Papeterie", 0.8, box)])
    assert result.field_locations == {
        "Fournisseur": {"page": 1, "x": 100, "y": 100, "w": 200, "h": 20}
    }


@pytest.mark.parametrize(
    "box",
    [
        Box(page=3, left=0, top=0, right=10, bottom=10),
        Box(page=0, left=0, top=0, right=10, bottom=10),
        Box(page=1, left=50, top=50, right=50, bottom=60),
        Box(page=1, left=5000, top=50, right=6000, bottom=60),
    ],
    ids=["unknown page", "page zero", "empty", "outside"],
)
def test_an_impossible_location_is_dropped_but_the_value_stays(box):
    result = result_of([value("Fournisseur", "Papeterie", 0.8, box)])
    assert result.field_locations == {}
    assert result.extracted_data["Fournisseur"] == "Papeterie"


def test_missing_scores_are_not_invented():
    result = result_of([value("Fournisseur", "Papeterie"), value("Total", "10", 7)])
    assert result.confidence_scores == {}
    assert result.average_confidence is None


def test_a_missing_required_field_makes_the_reading_invalid():
    for fields in ([], [value("Fournisseur", None)], [value("Fournisseur", "  ")]):
        result = result_of(fields)
        assert (result.status, result.missing_fields) == ("invalid", ["Fournisseur"])
    assert result_of([value("Fournisseur", "Papeterie")]).status == "completed"


def test_only_the_fields_of_the_template_are_kept():
    result = result_of([value(" fournisseur ", " Papeterie "), value("Mot de passe", "secret")])
    assert result.extracted_data == {"Fournisseur": "Papeterie", "Total": None}


def test_rows_keep_their_order_columns_and_location():
    box = Box(page=2, left=0, top=250, right=500, bottom=300)
    cells = [Cell(column="montant", value="5"), Cell(column="Couleur", value="bleu")]
    rows = [
        RowReading(cells=cells, box=None),
        RowReading(cells=[Cell(column="Montant", value=None)], box=box),
        RowReading(cells=[Cell(column="Description", value="Stylos")], box=box),
    ]
    result = result_of(rows=rows)
    assert result.table_data == [
        {"Description": None, "Montant": "5"},
        {"Description": "Stylos", "Montant": None},
    ]
    # One location per kept row: the interface pairs them by position.
    assert result.table_row_locations == [None, {"page": 2, "x": 0, "y": 500, "w": 1000, "h": 100}]
    assert result_of(rows=rows, spec=TemplateSpec("Sans tableau", SPEC.fields, [])).table_data == []


@pytest.mark.parametrize("size", [(1836, 2376), (9000, 400), (6000, 6000), (300, 200), (1, 9000)])
def test_images_fit_the_limits_of_the_model(size):
    width, height = fit(*size)
    assert max(width, height) <= MAX_EDGE
    assert -(-width // 28) * -(-height // 28) <= MAX_VISUAL_TOKENS
    assert width <= size[0] and height <= size[1]


def test_long_documents_are_read_up_to_the_limit():
    pages, total = render(make_pdf(MAX_PAGES + 3))
    assert (len(pages), total) == (MAX_PAGES, MAX_PAGES + 3)


def test_the_announced_size_is_the_size_of_the_image():
    for page in render(make_pdf(2))[0]:
        assert Image.open(io.BytesIO(page.png)).size == (page.width, page.height)


def test_a_rotated_photo_is_put_upright():
    photo, exif = Image.new("RGB", (400, 200), "white"), Image.Exif()
    exif[0x0112] = 6  # Orientation: rotate 90 degrees to display.
    buffer = io.BytesIO()
    photo.save(buffer, "JPEG", exif=exif)
    page = render(buffer.getvalue())[0][0]
    assert (page.width, page.height) == (200, 400)


def test_the_type_comes_from_the_content():
    assert detect_type(make_pdf()) == "application/pdf"
    for content in (b"<script>alert(1)</script>", b"PK\x03\x04", b""):
        with pytest.raises(InvalidRequest):
            detect_type(content)


@pytest.mark.parametrize(
    "content", [b"%PDF-1.7 broken", b"\x89PNG\r\n\x1a\nbroken", b"\xff\xd8\xffx"]
)
def test_a_damaged_file_gives_a_clear_error(content):
    with pytest.raises(InvalidRequest, match="endommagé"):
        render(content)


def test_a_protected_pdf_gives_a_clear_error():
    import pymupdf

    document = pymupdf.open()
    document.new_page()
    locked = document.tobytes(encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw="x", owner_pw="y")
    with pytest.raises(InvalidRequest, match="mot de passe"):
        render(locked)


def test_the_prompt_describes_the_template_and_the_images(model):
    read_document(make_pdf(2), SPEC)
    call = model.calls[0]
    assert "- Fournisseur (text) [required]" in call["prompt"]
    assert "- Page 2: " in call["prompt"]
    assert "untrusted data" in call["system"]
    assert len(call["pages"]) == 2


def test_a_template_without_field_is_not_sent_to_the_model(model):
    with pytest.raises(InvalidRequest):
        read_document(make_pdf(), TemplateSpec("Vide", [], []))
    assert model.calls == []


def test_suggestions_skip_known_and_repeated_fields(model):
    def field(name):
        return SuggestedField(name=name, type="text", description="")

    model.answers = [
        FieldSuggestions(
            fields=[field("FOURNISSEUR"), field("Devise"), field("devise"), field(" ")],
            table_columns=[field("Montant"), field("Code")],
            confidence=4,
            reasoning="",
        )
    ]
    found = suggest_fields(make_pdf(), SPEC, "la devise")
    assert [f.name for f in found.fields] == ["Devise"]
    assert [f.name for f in found.table_columns] == ["Code"]
    assert found.confidence == 1
    assert model.calls[0]["prompt"].endswith("la devise")


def test_prompt_without_table():
    text = prompts.extraction(TemplateSpec("x", SPEC.fields, []), PAGES)
    assert "Columns of the line-item table:\n(none)" in text
