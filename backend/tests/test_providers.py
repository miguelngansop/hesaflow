"""What is sent to each provider, and what happens when it fails."""

import httpx
import httpx2
import pytest

from app.ai.pages import Page
from app.ai.providers import AnthropicProvider, OpenAIProvider
from app.ai.schemas import DocumentReading
from app.errors import ExtractionError

PAGES = [Page(b"png-bytes", 100, 200)]
ANSWER = (
    '{"fields": [{"name": "Total", "value": "10", "confidence": 0.9, "box": null}], "rows": []}'
)


def anthropic_answer(text: str, stop_reason: str = "end_turn") -> dict:
    return {
        "id": "msg_1",
        "type": "message",
        "role": "assistant",
        "model": "claude-test",
        "content": [{"type": "text", "text": text}],
        "stop_reason": stop_reason,
        "stop_sequence": None,
        "usage": {"input_tokens": 1, "output_tokens": 1},
    }


def openai_answer(text: str, finish_reason: str = "stop") -> dict:
    message = {"role": "assistant", "content": text, "refusal": None}
    return {
        "id": "chat_1",
        "object": "chat.completion",
        "created": 0,
        "model": "gpt-test",
        "choices": [{"index": 0, "message": message, "finish_reason": finish_reason}],
    }


# The last item is the HTTP library of the SDK.
PROVIDERS = {
    "anthropic": (AnthropicProvider, anthropic_answer, "max_tokens", httpx2),
    "openai": (OpenAIProvider, openai_answer, "length", httpx),
}


@pytest.fixture(params=PROVIDERS)
def setup(request):
    """Returns `ask`, which runs a provider against a fake server, and the answer builder."""
    provider_class, build, cut_off, http = PROVIDERS[request.param]

    def ask(status: int, body: dict | None = None):
        requests = []

        def serve(received):
            requests.append(received)
            if body is None and status == 0:
                raise http.ConnectError("no network", request=received)
            return http.Response(status, json=body or {"error": {"message": "refused"}})

        provider = provider_class("test-key", "test-model")
        provider._client = provider._client.with_options(
            http_client=http.Client(transport=http.MockTransport(serve)), max_retries=0
        )
        return provider.ask("system text", "prompt text", PAGES, DocumentReading), requests

    return ask, build, cut_off


def test_the_answer_is_parsed(setup):
    ask, build, _ = setup
    answer, requests = ask(200, build(ANSWER))
    assert answer.fields[0].value == "10"
    sent = requests[0].read().decode()
    # Base64 of the page, the instructions and the schema.
    assert "cG5nLWJ5dGVz" in sent and "system text" in sent and "prompt text" in sent
    assert "json_schema" in sent and "confidence" in sent


@pytest.mark.parametrize(
    ("status", "retryable"),
    [(0, True), (429, True), (500, True), (529, True), (400, False), (401, False)],
)
def test_only_passing_failures_are_retried(setup, status, retryable):
    ask, _, _ = setup
    with pytest.raises(ExtractionError) as caught:
        ask(status)
    assert caught.value.retryable is retryable
    assert "refused" not in caught.value.message


def test_an_unusable_answer_is_an_error_not_an_empty_result(setup):
    ask, build, cut_off = setup
    for body in (build(ANSWER[:40], cut_off), build(ANSWER[:40]), build('{"fields": 3}')):
        with pytest.raises(ExtractionError):
            ask(200, body)
