"""Shapes the model must answer with, and the result the rest of the app uses.

Fields are listed as `{name, value}` pairs instead of being object keys: the schema is
then the same for every template, and a field name can hold any character.
"""

from dataclasses import dataclass
from typing import Literal

from pydantic import BaseModel


class Box(BaseModel):
    """Pixels from the top left corner of the page image. Pages start at 1."""

    page: int
    left: int
    top: int
    right: int
    bottom: int


class FieldReading(BaseModel):
    name: str
    value: str | None
    confidence: float | None
    box: Box | None


class Cell(BaseModel):
    column: str
    value: str | None


class RowReading(BaseModel):
    cells: list[Cell]
    box: Box | None


class DocumentReading(BaseModel):
    fields: list[FieldReading]
    rows: list[RowReading]


FieldType = Literal["text", "number", "date", "currency"]


class SuggestedField(BaseModel):
    name: str
    type: FieldType
    description: str


class FieldSuggestions(BaseModel):
    fields: list[SuggestedField]
    table_columns: list[SuggestedField]
    confidence: float
    reasoning: str


@dataclass(frozen=True)
class FieldSpec:
    name: str
    type: str
    required: bool = False
    description: str | None = None


@dataclass(frozen=True)
class TemplateSpec:
    """What to look for: the only thing the AI layer knows about templates and instances."""

    name: str
    fields: list[FieldSpec]
    columns: list[FieldSpec]


@dataclass
class ExtractionResult:
    extracted_data: dict[str, str | None]
    table_data: list[dict[str, str | None]]
    confidence_scores: dict[str, float]
    field_locations: dict[str, dict[str, int]]
    # One entry per row of `table_data`, None when the row could not be located.
    table_row_locations: list[dict[str, int] | None]
    missing_fields: list[str]
    pages: int
    pages_read: int
    provider: str
    model: str

    @property
    def status(self) -> str:
        return "invalid" if self.missing_fields else "completed"

    @property
    def average_confidence(self) -> float | None:
        scores = self.confidence_scores.values()
        return round(sum(scores) / len(scores), 3) if scores else None
