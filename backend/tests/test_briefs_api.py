"""API tests for POST /api/briefs/generate."""

from fastapi.testclient import TestClient

from app.main import app
from app.routers import briefs as briefs_router
from app.schemas.brief import (
    MissingRequirement,
    RawClarificationQuestion,
    RawConfirmedRequirement,
    RawDeliverable,
    RawExtractedBrief,
    RawUnclearRequirement,
)
from app.utils.errors import GeminiConfigurationError, GeminiExtractionError

client = TestClient(app)


def test_generate_rejects_short_or_blank_request() -> None:
    for bad_input in ("", "   ", "too short", " " * 30 + "short"):
        response = client.post(
            "/api/briefs/generate",
            json={"raw_request": bad_input},
        )
        assert response.status_code == 422


def test_generate_rejects_missing_field_and_malformed_json() -> None:
    missing = client.post("/api/briefs/generate", json={})
    assert missing.status_code == 422

    malformed = client.post(
        "/api/briefs/generate",
        content="{not valid json",
        headers={"Content-Type": "application/json"},
    )
    assert malformed.status_code == 422


def test_generate_returns_503_when_gemini_not_configured(monkeypatch) -> None:
    def _raise_config_error(*args, **kwargs):
        raise GeminiConfigurationError("GEMINI_API_KEY is not configured.")

    monkeypatch.setattr(briefs_router, "extract_brief_with_gemini", _raise_config_error)

    response = client.post(
        "/api/briefs/generate",
        json={"raw_request": "We need an internal HR portal for tracking PTO requests."},
    )

    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_generate_returns_502_when_gemini_extraction_fails(monkeypatch) -> None:
    def _raise_extraction_error(*args, **kwargs):
        raise GeminiExtractionError("Gemini extraction request failed (RuntimeError).")

    monkeypatch.setattr(briefs_router, "extract_brief_with_gemini", _raise_extraction_error)

    response = client.post(
        "/api/briefs/generate",
        json={"raw_request": "We need an internal HR portal for tracking PTO requests."},
    )

    assert response.status_code == 502
    assert "extraction request failed" in response.json()["detail"]


def test_generate_verifies_quotes_and_flags_unverified_honestly(monkeypatch) -> None:
    raw_request = (
        "Hi team, we want an e-commerce store for handmade candles with Stripe checkout. "
        "It needs to feel warm and premium."
    )

    mock_extracted = RawExtractedBrief(
        title="Handmade Candles E-commerce Store",
        summary="An e-commerce store for handmade candles with Stripe checkout.",
        confirmed_requirements=[
            RawConfirmedRequirement(
                id="REQ-1",
                title="Stripe checkout",
                description="Support checkout via Stripe.",
                category="integration",
                evidence_quote="Stripe checkout",
            ),
            RawConfirmedRequirement(
                id="REQ-2",
                title="Hallucinated mobile app",
                description="Fabricated quote test to verify strict rejection.",
                category="functional",
                evidence_quote="native iOS and Android apps",
            ),
        ],
        unclear_requirements=[
            RawUnclearRequirement(
                id="UNC-1",
                topic="Visual tone",
                reason="'warm and premium' is subjective without brand references.",
                evidence_quote="feel warm and premium",
            )
        ],
        missing_requirements=[
            MissingRequirement(
                id="MIS-1",
                area="Shipping & Tax",
                description="No shipping zones, carriers, or tax rules specified.",
                impact="Impacts checkout setup and launch timeline.",
                priority="high",
            )
        ],
        deliverables=[
            RawDeliverable(
                id="DEL-1",
                title="Storefront with Stripe checkout",
                description="Responsive storefront wired to Stripe payment flow.",
                linked_requirement_ids=["REQ-1"],
            )
        ],
        clarification_questions=[
            RawClarificationQuestion(
                id="Q-1",
                question="Which countries will you ship to, and how should taxes be calculated?",
                priority="high",
                related_gap_id="MIS-1",
                why_it_matters="Needed to configure shipping rates and checkout compliance.",
            )
        ],
    )

    def _fake_extract(raw_text: str, *, project_hint: str | None = None):
        assert raw_text == raw_request
        assert project_hint == "Retail brand"
        return mock_extracted, "gemini-test-model"

    monkeypatch.setattr(briefs_router, "extract_brief_with_gemini", _fake_extract)

    response = client.post(
        "/api/briefs/generate",
        json={"raw_request": raw_request, "project_hint": "Retail brand"},
    )

    assert response.status_code == 200
    data = response.json()

    assert data["model_used"] == "gemini-test-model"
    assert data["raw_request"] == raw_request
    assert data["verification_summary"] == {
        "total_quotes": 3,
        "verified_quotes": 2,
        "unverified_quotes": 1,
        "demoted_to_unclear": 1,
    }

    # Only verified requirement remains in confirmed_requirements
    assert len(data["brief"]["confirmed_requirements"]) == 1
    req1 = data["brief"]["confirmed_requirements"][0]
    assert req1["id"] == "REQ-1"
    assert req1["evidence"]["verified"] is True
    assert req1["evidence"]["match_type"] == "exact"
    assert (
        raw_request[req1["evidence"]["start_index"] : req1["evidence"]["end_index"]]
        == "Stripe checkout"
    )

    # Unsupported REQ-2 is demoted to unclear_requirements with null offsets
    unclear_by_id = {item["id"]: item for item in data["brief"]["unclear_requirements"]}
    assert "REQ-2" in unclear_by_id
    req2 = unclear_by_id["REQ-2"]
    assert req2["evidence"]["verified"] is False
    assert req2["evidence"]["match_type"] == "unverified"
    assert req2["evidence"]["start_index"] is None
    assert req2["evidence"]["end_index"] is None
    assert req2["evidence"]["matched_text"] is None

    unc1 = unclear_by_id["UNC-1"]
    assert unc1["evidence"]["verified"] is True
    assert unc1["evidence"]["matched_text"] == "feel warm and premium"
    assert len(data["brief"]["missing_requirements"]) == 1
    assert len(data["brief"]["deliverables"]) == 1
    assert len(data["brief"]["clarification_questions"]) == 1
