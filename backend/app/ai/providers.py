"""Vision model providers. Both return an instance of the requested schema."""

import base64
import logging
from functools import lru_cache
from typing import Protocol

import anthropic
import openai
from pydantic import BaseModel, ValidationError

from app.ai.pages import Page
from app.config import settings
from app.errors import ExtractionError, ServiceUnavailable

logger = logging.getLogger(__name__)

# Long tables need room, and the model's own reasoning counts too.
MAX_TOKENS = 16_000
TIMEOUT_SECONDS = 180

UNREADABLE = "Le modèle n'a pas pu lire ce document."
BUSY = "Le service de lecture est momentanément indisponible."


class VisionProvider(Protocol):
    name: str
    model: str

    def ask[T: BaseModel](
        self, system: str, prompt: str, pages: list[Page], answer: type[T]
    ) -> T: ...


class AnthropicProvider:
    name = "anthropic"

    def __init__(self, api_key: str, model: str) -> None:
        self.model = model
        self._client = anthropic.Anthropic(api_key=api_key, timeout=TIMEOUT_SECONDS)

    def ask[T: BaseModel](self, system: str, prompt: str, pages: list[Page], answer: type[T]) -> T:
        images = [
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": "image/png",
                    "data": base64.standard_b64encode(page.png).decode(),
                },
            }
            for page in pages
        ]
        try:
            response = self._client.messages.parse(
                model=self.model,
                max_tokens=MAX_TOKENS,
                thinking={"type": "adaptive"},
                system=system,
                messages=[{"role": "user", "content": [*images, {"type": "text", "text": prompt}]}],
                output_format=answer,
            )
        except ValidationError as error:
            # The answer was cut off or does not match the schema.
            raise ExtractionError(UNREADABLE, retryable=True) from error
        except (anthropic.RateLimitError, anthropic.APIConnectionError) as error:
            raise ExtractionError(BUSY, retryable=True) from error
        except anthropic.APIStatusError as error:
            logger.error("Anthropic returned %s", error.status_code)
            raise ExtractionError(BUSY, retryable=error.status_code >= 500) from error

        if response.stop_reason != "end_turn" or response.parsed_output is None:
            logger.warning("Unusable answer, stop reason: %s", response.stop_reason)
            raise ExtractionError(UNREADABLE)
        return response.parsed_output


class OpenAIProvider:
    name = "openai"

    def __init__(self, api_key: str, model: str) -> None:
        self.model = model
        self._client = openai.OpenAI(api_key=api_key, timeout=TIMEOUT_SECONDS)

    def ask[T: BaseModel](self, system: str, prompt: str, pages: list[Page], answer: type[T]) -> T:
        images = [
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:image/png;base64,{base64.standard_b64encode(page.png).decode()}",
                    "detail": "high",
                },
            }
            for page in pages
        ]
        try:
            response = self._client.chat.completions.parse(
                model=self.model,
                max_completion_tokens=MAX_TOKENS,
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": [*images, {"type": "text", "text": prompt}]},
                ],
                response_format=answer,
            )
        except (
            ValidationError,
            openai.LengthFinishReasonError,
            openai.ContentFilterFinishReasonError,
        ) as error:
            raise ExtractionError(UNREADABLE) from error
        except (openai.RateLimitError, openai.APIConnectionError) as error:
            raise ExtractionError(BUSY, retryable=True) from error
        except openai.APIStatusError as error:
            logger.error("OpenAI returned %s", error.status_code)
            raise ExtractionError(BUSY, retryable=error.status_code >= 500) from error

        parsed = response.choices[0].message.parsed
        if parsed is None:
            raise ExtractionError(UNREADABLE)
        return parsed


def is_configured() -> bool:
    return bool(settings.anthropic_api_key or settings.openai_api_key)


@lru_cache(maxsize=1)
def get_provider() -> VisionProvider:
    if settings.anthropic_api_key:
        return AnthropicProvider(settings.anthropic_api_key, settings.anthropic_model)
    if settings.openai_api_key:
        return OpenAIProvider(settings.openai_api_key, settings.openai_model)
    raise ServiceUnavailable("Aucun fournisseur IA n'est configuré sur ce serveur.")
