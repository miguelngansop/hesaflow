"""Stands in for the vision model in the demo, when no API key is set.

It only knows the sample documents of this folder. Their readings were written along
with the documents, by `make_samples`: they show the application, not the quality of a
model. Any other document is refused rather than answered with invented data.
"""

import hashlib
import json
from functools import lru_cache
from pathlib import Path
from typing import Any

from pydantic import BaseModel

from app.ai.pages import Page
from app.errors import ExtractionError

SAMPLES = Path(__file__).parent / "samples"
UNKNOWN_DOCUMENT = (
    "Sans clé d'API, la démo ne lit que ses documents d'exemple. "
    "Ajoutez ANTHROPIC_API_KEY ou OPENAI_API_KEY pour lire les vôtres."
)


@lru_cache(maxsize=1)
def _readings() -> dict[str, dict[str, Any]]:
    """Readings by SHA-256 of the document."""
    prepared = json.loads((SAMPLES / "readings.json").read_text())
    return {
        hashlib.sha256((SAMPLES / name).read_bytes()).hexdigest(): reading
        for name, reading in prepared.items()
    }


class DemoProvider:
    name = "demo"
    model = "prepared-reading"

    def __init__(self, content: bytes) -> None:
        self._reading = _readings().get(hashlib.sha256(content).hexdigest())

    def ask[T: BaseModel](self, system: str, prompt: str, pages: list[Page], answer: type[T]) -> T:
        if self._reading is None:
            raise ExtractionError(UNKNOWN_DOCUMENT)
        prepared = json.loads(json.dumps(self._reading[answer.__name__]))
        for item in [*prepared.get("fields", []), *prepared.get("rows", [])]:
            if box := item.get("box"):
                item["box"] = self._to_pixels(box, pages[box["page"] - 1])
        return answer.model_validate(prepared)

    @staticmethod
    def _to_pixels(box: dict[str, float], page: Page) -> dict[str, int]:
        """Prepared boxes are fractions of the page. A model answers in pixels."""
        return {
            "page": int(box["page"]),
            "left": round(box["left"] * page.width),
            "right": round(box["right"] * page.width),
            "top": round(box["top"] * page.height),
            "bottom": round(box["bottom"] * page.height),
        }
