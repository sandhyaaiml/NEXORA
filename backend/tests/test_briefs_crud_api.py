"""API tests for Supabase persistence CRUD endpoints and generate auto-save."""

from datetime import datetime, timezone
from uuid import UUID

from fastapi.testclient import TestClient

from app.main import app
from app.routers import briefs as briefs_router
from app.schemas.brief import (
    ProjectBriefData,
    RawConfirmedRequirement,
    RawExtractedBrief,
    StoredBrief,
    StoredBriefCounts,
    StoredBriefSummary,
    VerificationSummary,
)
from app.utils.errors import (
    BriefNotFoundError,
    SupabaseConfigurationError,
    SupabasePersistenceError,
)

client = TestClient(app)

SAMPLE_ID = UUID("aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee")
NOW = datetime(2026, 12, 25, 16, 0, 0, tzinfo=timezone.utc)


def _stored_brief(title: str = "Coffee Portal") -> StoredBrief:
    brief = ProjectBriefData(
        title=title,
        summary="Specialty coffee subscription portal.",
    )
    return StoredBrief(
        id=SAMPLE_ID,
        title=title,
        project_hint="Coffee",
        raw_request="We need a specialty coffee roastery subscription storefront.",
        original_brief=brief,
        brief_data=brief,
        verification_summary=VerificationSummary(
            total_quotes=0,
            verified_quotes=0,
            unverified_quotes=0,
            demoted_to_unclear=0,
        ),
        model_used="gemini-3.5-flash-lite",
        status="draft",
        created_at=NOW,
        updated_at=NOW,
    )


def test_generate_auto_saves_when_supabase_succeeds(monkeypatch) -> None:
    raw = "We need a website where customers can browse our coffee beans and subscribe."

    monkeypatch.setattr(
        briefs_router,
        "extract_brief_with_gemini",
        lambda *args, **kwargs: (
            RawExtractedBrief(
                title="Coffee Portal",
                summary="Coffee subscription website.",
                confirmed_requirements=[
                    RawConfirmedRequirement(
                        id="REQ-1",
                        title="Browse beans",
                        description="Customers can browse coffee beans.",
                        category="functional",
                        evidence_quote="browse our coffee beans",
                    )
                ],
            ),
            "gemini-3.5-flash-lite",
        ),
    )
    monkeypatch.setattr(
        briefs_router,
        "create_brief",
        lambda **kwargs: _stored_brief("Coffee Portal"),
    )

    resp = client.post("/api/briefs/generate", json={"raw_request": raw})

    assert resp.status_code == 200
    data = resp.json()
    assert data["saved"] is True
    assert data["save_error"] is None
    assert data["id"] == str(SAMPLE_ID)
    assert data["brief"]["confirmed_requirements"][0]["evidence"]["verified"] is True


def test_generate_succeeds_with_saved_false_when_supabase_unavailable(monkeypatch) -> None:
    raw = "We need a website where customers can browse our coffee beans and subscribe."

    monkeypatch.setattr(
        briefs_router,
        "extract_brief_with_gemini",
        lambda *args, **kwargs: (
            RawExtractedBrief(
                title="Coffee Portal",
                summary="Coffee subscription website.",
            ),
            "gemini-3.5-flash-lite",
        ),
    )

    def _raise_unconfigured(**kwargs):
        raise SupabaseConfigurationError("Supabase is not configured.")

    monkeypatch.setattr(briefs_router, "create_brief", _raise_unconfigured)

    resp = client.post("/api/briefs/generate", json={"raw_request": raw})

    assert resp.status_code == 200
    data = resp.json()
    assert data["saved"] is False
    assert data["id"] is None
    assert "Supabase is not configured" in data["save_error"]


def test_list_briefs_returns_items_and_total(monkeypatch) -> None:
    summary = StoredBriefSummary(
        id=SAMPLE_ID,
        title="Coffee Portal",
        summary="Specialty coffee subscription portal.",
        project_hint="Coffee",
        status="draft",
        model_used="gemini-3.5-flash-lite",
        verification_summary=VerificationSummary(
            total_quotes=1,
            verified_quotes=1,
            unverified_quotes=0,
            demoted_to_unclear=0,
        ),
        counts=StoredBriefCounts(confirmed=1, unclear=0, missing=2, deliverables=1, questions=2),
        created_at=NOW,
        updated_at=NOW,
    )
    monkeypatch.setattr(briefs_router, "list_briefs", lambda **kwargs: ([summary], 1))

    resp = client.get("/api/briefs")
    assert resp.status_code == 200
    assert resp.json()["total"] == 1
    assert resp.json()["items"][0]["id"] == str(SAMPLE_ID)


def test_list_briefs_returns_503_when_unconfigured(monkeypatch) -> None:
    def _raise(**kwargs):
        raise SupabaseConfigurationError("Supabase is not configured.")

    monkeypatch.setattr(briefs_router, "list_briefs", _raise)
    resp = client.get("/api/briefs")
    assert resp.status_code == 503


def test_explicit_save_brief_returns_201(monkeypatch) -> None:
    stored = _stored_brief()
    monkeypatch.setattr(briefs_router, "create_brief", lambda **kwargs: stored)

    resp = client.post(
        "/api/briefs",
        json={
            "raw_request": stored.raw_request,
            "project_hint": stored.project_hint,
            "original_brief": stored.original_brief.model_dump(mode="json"),
            "brief_data": stored.brief_data.model_dump(mode="json"),
            "verification_summary": stored.verification_summary.model_dump(mode="json"),
            "model_used": stored.model_used,
            "status": "draft",
        },
    )
    assert resp.status_code == 201
    assert resp.json()["id"] == str(SAMPLE_ID)


def test_get_brief_validates_uuid_and_handles_404(monkeypatch) -> None:
    bad = client.get("/api/briefs/not-a-uuid")
    assert bad.status_code == 422

    def _raise_missing(_id):
        raise BriefNotFoundError("Brief was not found.")

    monkeypatch.setattr(briefs_router, "get_brief_by_id", _raise_missing)
    missing = client.get(f"/api/briefs/{SAMPLE_ID}")
    assert missing.status_code == 404


def test_patch_brief_rejects_empty_body_and_updates(monkeypatch) -> None:
    empty = client.patch(f"/api/briefs/{SAMPLE_ID}", json={})
    assert empty.status_code == 422

    monkeypatch.setattr(
        briefs_router,
        "update_brief",
        lambda brief_id, **kwargs: _stored_brief("Edited Title"),
    )
    ok = client.patch(
        f"/api/briefs/{SAMPLE_ID}",
        json={"title": "Edited Title", "status": "reviewed"},
    )
    assert ok.status_code == 200
    assert ok.json()["title"] == "Edited Title"


def test_delete_brief_returns_204_and_maps_502(monkeypatch) -> None:
    monkeypatch.setattr(briefs_router, "delete_brief", lambda _id: None)
    ok = client.delete(f"/api/briefs/{SAMPLE_ID}")
    assert ok.status_code == 204

    def _raise_db(_id):
        raise SupabasePersistenceError("Database timeout.")

    monkeypatch.setattr(briefs_router, "delete_brief", _raise_db)
    err = client.delete(f"/api/briefs/{SAMPLE_ID}")
    assert err.status_code == 502
