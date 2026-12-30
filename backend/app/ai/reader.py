"""Reads a document with a template, and checks what the model answered."""

from app.ai import prompts
from app.ai.pages import Page, render
from app.ai.providers import VisionProvider, get_provider, is_configured
from app.ai.schemas import (
    Box,
    DocumentReading,
    ExtractionResult,
    FieldSpec,
    FieldSuggestions,
    SuggestedField,
    TemplateSpec,
)
from app.config import settings
from app.demo.reader import DemoProvider
from app.errors import InvalidRequest


def read_document(content: bytes, spec: TemplateSpec) -> ExtractionResult:
    if not spec.fields and not spec.columns:
        raise InvalidRequest("Ce modèle ne contient aucun champ à lire.")
    pages, page_count = render(content)
    provider = _provider_for(content)
    reading = provider.ask(prompts.SYSTEM, prompts.extraction(spec, pages), pages, DocumentReading)
    return build_result(reading, spec, pages, page_count, provider.name, provider.model)


def suggest_fields(content: bytes, spec: TemplateSpec, request: str | None) -> FieldSuggestions:
    pages, _ = render(content)
    provider = _provider_for(content)
    suggestions = provider.ask(
        prompts.SYSTEM, prompts.suggestion(spec, pages, request), pages, FieldSuggestions
    )
    return FieldSuggestions(
        fields=_only_new(suggestions.fields, spec.fields),
        table_columns=_only_new(suggestions.table_columns, spec.columns),
        confidence=min(max(suggestions.confidence, 0.0), 1.0),
        reasoning=suggestions.reasoning,
    )


def _provider_for(content: bytes) -> VisionProvider:
    if settings.demo_mode and not is_configured():
        # Without a key, the demo answers from the prepared readings of its samples.
        return DemoProvider(content)
    return get_provider()


def build_result(
    reading: DocumentReading,
    spec: TemplateSpec,
    pages: list[Page],
    page_count: int,
    provider: str,
    model: str,
) -> ExtractionResult:
    """Keeps what the template asks for, and nothing the model did not say.

    A score or a location the model left out stays absent. It is never replaced by a
    default, because a person decides from it what needs checking.
    """
    readings = {_key(item.name): item for item in reading.fields}
    data: dict[str, str | None] = {}
    scores: dict[str, float] = {}
    locations: dict[str, dict[str, int]] = {}
    for field in spec.fields:
        item = readings.get(_key(field.name))
        data[field.name] = _clean(item.value) if item else None
        if item is None or data[field.name] is None:
            continue
        if item.confidence is not None and 0 <= item.confidence <= 1:
            scores[field.name] = item.confidence
        if location := _locate(item.box, pages):
            locations[field.name] = location

    columns = {_key(column.name): column.name for column in spec.columns}
    rows: list[dict[str, str | None]] = []
    row_locations: list[dict[str, int] | None] = []
    for row in reading.rows if columns else []:
        cells = {
            columns[_key(cell.column)]: _clean(cell.value)
            for cell in row.cells
            if _key(cell.column) in columns
        }
        if any(cells.values()):
            rows.append({column.name: cells.get(column.name) for column in spec.columns})
            row_locations.append(_locate(row.box, pages))

    return ExtractionResult(
        extracted_data=data,
        table_data=rows,
        confidence_scores=scores,
        field_locations=locations,
        table_row_locations=row_locations,
        missing_fields=[f.name for f in spec.fields if f.required and data[f.name] is None],
        pages=page_count,
        pages_read=len(pages),
        provider=provider,
        model=model,
    )


def _key(name: str) -> str:
    return " ".join(name.split()).casefold()


def _clean(value: str | None) -> str | None:
    return (value or "").strip() or None


def _locate(box: Box | None, pages: list[Page]) -> dict[str, int] | None:
    """Pixels to thousandths of the page, so the interface can draw it at any size."""
    if box is None or not 1 <= box.page <= len(pages):
        return None
    page = pages[box.page - 1]
    left, right = (min(max(x, 0), page.width) for x in (box.left, box.right))
    top, bottom = (min(max(y, 0), page.height) for y in (box.top, box.bottom))
    if right <= left or bottom <= top:
        return None
    x, y = round(left * 1000 / page.width), round(top * 1000 / page.height)
    return {
        "page": box.page,
        "x": x,
        "y": y,
        "w": max(1, round(right * 1000 / page.width) - x),
        "h": max(1, round(bottom * 1000 / page.height) - y),
    }


def _only_new(suggested: list[SuggestedField], existing: list[FieldSpec]) -> list[SuggestedField]:
    seen = {_key(field.name) for field in existing}
    result = []
    for field in suggested:
        if (key := _key(field.name)) and key not in seen:
            seen.add(key)
            result.append(field)
    return result
