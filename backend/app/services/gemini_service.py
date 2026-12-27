
"""Gemini API extraction service using the official google-genai SDK."""

from __future__ import annotations

import logging
from typing import Any

from pydantic import ValidationError

from app.config import Settings, get_settings
from app.schemas.brief import RawExtractedBrief
from app.utils.errors import (
    GeminiConfigurationError,
    GeminiExtractionError,
)

logger = logging.getLogger(__name__)

SYSTEM_INSTRUCTION = """You are BriefReady, a careful senior project analyst who converts
unstructured client project requests into structured, strictly grounded project briefs.

Rules (follow strictly):
1. CONFIRMED REQUIREMENTS: Only include requirements explicitly requested in the text.
   Do not invent features, budgets, deadlines, or technical stacks that were not stated.
2. EXACT EVIDENCE QUOTES: For every confirmed_requirement and unclear_requirement,
   copy evidence_quote VERBATIM character-for-character from the client request.
   Never paraphrase, never merge non-contiguous lines, and never fabricate a quote.
3. UNCLEAR REQUIREMENTS: Capture statements that appear in the text but are vague,
   ambiguous, subjective, or underspecified.
4. MISSING REQUIREMENTS: Identify important project brief dimensions NOT mentioned
   anywhere in the request. Do not attach quotes to missing requirements.
5. DELIVERABLES: Derive concrete, actionable deliverables traceable to requirement IDs.
6. CLARIFICATION QUESTIONS: Write polite, specific, prioritized questions for the client.
7. Maintain consistent short IDs: REQ-1.., UNC-1.., MIS-1.., DEL-1.., Q-1..
8. Base the project title and summary strictly on the provided client request.
"""


def build_extraction_prompt(
    raw_request: str,
    project_hint: str | None = None,
) -> str:
    """Build the user prompt passed to Gemini."""
    parts: list[str] = []

    if project_hint:
        parts.append(f"Optional project context: {project_hint}")

    parts.append(
        "Analyze the client project request below and extract the structured brief.\n\n"
        "--- CLIENT REQUEST START ---\n"
        f"{raw_request}\n"
        "--- CLIENT REQUEST END ---"
    )

    return "\n\n".join(parts)


def _create_genai_client(api_key: str) -> Any:
    """Create the official Google GenAI client."""
    try:
        from google import genai
    except ImportError as exc:
        raise GeminiConfigurationError(
            "The google-genai SDK is not installed."
        ) from exc

    return genai.Client(api_key=api_key)


def _build_generation_config() -> Any:
    """Build structured JSON generation configuration."""
    try:
        from google.genai import types
    except ImportError as exc:
        raise GeminiConfigurationError(
            "The google-genai SDK is not installed."
        ) from exc

    return types.GenerateContentConfig(
        system_instruction=SYSTEM_INSTRUCTION,
        response_mime_type="application/json",
        response_schema=RawExtractedBrief,
        temperature=0.1,
    )


def _parse_response(response: Any) -> RawExtractedBrief:
    """Parse and validate Gemini response."""
    parsed = getattr(response, "parsed", None)

    if isinstance(parsed, RawExtractedBrief):
        return parsed

    if isinstance(parsed, dict):
        try:
            return RawExtractedBrief.model_validate(parsed)
        except ValidationError as exc:
            raise GeminiExtractionError(
                "Gemini structured response failed schema validation."
            ) from exc

    raw_text = getattr(response, "text", None)

    if not raw_text or not isinstance(raw_text, str) or not raw_text.strip():
        raise GeminiExtractionError("Gemini returned an empty response.")

    try:
        return RawExtractedBrief.model_validate_json(raw_text)
    except ValidationError as exc:
        raise GeminiExtractionError(
            "Gemini response did not match the expected JSON schema."
        ) from exc


def extract_brief_with_gemini(
    raw_request: str,
    *,
    project_hint: str | None = None,
    settings: Settings | None = None,
    client: Any | None = None,
) -> tuple[RawExtractedBrief, str]:
    """Extract a structured project brief using Gemini."""

    active_settings = settings or get_settings()
    model_name = active_settings.gemini_model.strip()

    if not model_name:
        raise GeminiConfigurationError(
            "GEMINI_MODEL is empty. Configure a valid model name."
        )

    if client is None:
        if not active_settings.gemini_configured:
            raise GeminiConfigurationError(
                "GEMINI_API_KEY is not configured."
            )

        active_client = _create_genai_client(
            active_settings.gemini_api_key
        )
    else:
        active_client = client

    config = _build_generation_config()

    prompt = build_extraction_prompt(
        raw_request=raw_request,
        project_hint=project_hint,
    )

    try:
        response = active_client.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config,
        )

    except Exception as exc:
        # Log the original exception for diagnosis.
        # Do not log API keys or request headers.
        logger.exception("Gemini generate_content failed")

        logger.error(
            "Gemini error details: type=%s, status=%s, message=%s",
            type(exc).__name__,
            getattr(exc, "status_code", None),
            str(exc),
        )

        raise GeminiExtractionError(
            f"Gemini extraction request failed ({type(exc).__name__}). "
            "Check API key, model access, quota, and network connectivity."
        ) from exc

    extracted = _parse_response(response)

    return extracted, model_name
