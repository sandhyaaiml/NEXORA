"""Unit tests for the Gemini extraction service (mocked SDK boundary)."""

from types import SimpleNamespace

import pytest

from app.config import Settings
from app.schemas.brief import RawExtractedBrief
from app.services.gemini_service import build_extraction_prompt, extract_brief_with_gemini
from app.utils.errors import GeminiConfigurationError, GeminiExtractionError


class _RecordingModels:
    def __init__(self, response=None, error: Exception | None = None) -> None:
        self._response = response
        self._error = error
        self.calls: list[dict] = []

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        if self._error is not None:
            raise self._error
        return self._response


class _FakeClient:
    def __init__(self, response=None, error: Exception | None = None) -> None:
        self.models = _RecordingModels(response=response, error=error)


def _sample_brief_json() -> str:
    return RawExtractedBrief(
        title="Client Portal Redesign",
        summary="Redesign the existing client portal with dashboards.",
        confirmed_requirements=[],
        unclear_requirements=[],
        missing_requirements=[],
        deliverables=[],
        clarification_questions=[],
    ).model_dump_json()


def test_build_extraction_prompt_includes_hint_and_delimiters() -> None:
    prompt = build_extraction_prompt(
        raw_request="Need a dashboard for sales metrics.",
        project_hint="B2B SaaS client",
    )
    assert "B2B SaaS client" in prompt
    assert "--- CLIENT REQUEST START ---" in prompt
    assert "Need a dashboard for sales metrics." in prompt
    assert "--- CLIENT REQUEST END ---" in prompt


def test_missing_api_key_raises_configuration_error() -> None:
    settings = Settings(gemini_api_key="", gemini_model="gemini-2.5-flash")

    with pytest.raises(GeminiConfigurationError, match="GEMINI_API_KEY"):
        extract_brief_with_gemini(
            "We need a simple web app to manage employee leave requests.",
            settings=settings,
        )


def test_empty_model_name_raises_configuration_error() -> None:
    settings = Settings(gemini_api_key="test-placeholder", gemini_model="   ")

    with pytest.raises(GeminiConfigurationError, match="GEMINI_MODEL"):
        extract_brief_with_gemini(
            "We need a simple web app to manage employee leave requests.",
            settings=settings,
            client=_FakeClient(),
        )


def test_uses_configured_model_and_structured_json_schema() -> None:
    settings = Settings(gemini_api_key="test-placeholder", gemini_model="gemini-custom-test")
    fake_client = _FakeClient(response=SimpleNamespace(text=_sample_brief_json(), parsed=None))

    extracted, model_used = extract_brief_with_gemini(
        "We need a client portal redesign with analytics dashboards.",
        project_hint="Internal ops",
        settings=settings,
        client=fake_client,
    )

    assert model_used == "gemini-custom-test"
    assert extracted.title == "Client Portal Redesign"
    assert len(fake_client.models.calls) == 1

    call = fake_client.models.calls[0]
    assert call["model"] == "gemini-custom-test"
    assert call["config"].response_mime_type == "application/json"
    assert call["config"].response_schema is RawExtractedBrief


def test_accepts_parsed_pydantic_object_from_sdk() -> None:
    parsed = RawExtractedBrief(
        title="Parsed Brief",
        summary="Returned directly via response.parsed.",
    )
    settings = Settings(gemini_api_key="test-placeholder", gemini_model="gemini-2.5-flash")
    fake_client = _FakeClient(response=SimpleNamespace(parsed=parsed, text=None))

    extracted, _ = extract_brief_with_gemini(
        "We need a simple portfolio website for our design studio.",
        settings=settings,
        client=fake_client,
    )

    assert extracted.title == "Parsed Brief"


def test_empty_response_raises_extraction_error() -> None:
    settings = Settings(gemini_api_key="test-placeholder", gemini_model="gemini-2.5-flash")
    fake_client = _FakeClient(response=SimpleNamespace(text="   ", parsed=None))

    with pytest.raises(GeminiExtractionError, match="empty response"):
        extract_brief_with_gemini(
            "We need a simple booking application for tutors and students.",
            settings=settings,
            client=fake_client,
        )


def test_invalid_json_schema_raises_extraction_error() -> None:
    settings = Settings(gemini_api_key="test-placeholder", gemini_model="gemini-2.5-flash")
    fake_client = _FakeClient(response=SimpleNamespace(text='{"wrong": true}', parsed=None))

    with pytest.raises(GeminiExtractionError, match="schema"):
        extract_brief_with_gemini(
            "We need a simple booking application for tutors and students.",
            settings=settings,
            client=fake_client,
        )


def test_sdk_exception_is_wrapped_without_leaking_secret() -> None:
    secret_value = "SUPER_SECRET_KEY_12345"
    settings = Settings(gemini_api_key=secret_value, gemini_model="gemini-2.5-flash")
    fake_client = _FakeClient(error=RuntimeError(f"upstream failed with {secret_value}"))

    with pytest.raises(GeminiExtractionError) as exc_info:
        extract_brief_with_gemini(
            "We need a simple booking application for tutors and students.",
            settings=settings,
            client=fake_client,
        )

    assert secret_value not in str(exc_info.value)
    assert "RuntimeError" in str(exc_info.value)
