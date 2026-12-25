"""API endpoints for project brief generation and Supabase CRUD persistence."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Response, status

from app.schemas.brief import (
    GenerateBriefRequest,
    GenerateBriefResponse,
    ListBriefsResponse,
    SaveBriefRequest,
    StoredBrief,
    UpdateBriefRequest,
)
from app.services.gemini_service import extract_brief_with_gemini
from app.services.quote_verifier import verify_brief_quotes
from app.services.supabase_service import (
    create_brief,
    delete_brief,
    get_brief_by_id,
    list_briefs,
    update_brief,
)
from app.utils.errors import (
    BriefNotFoundError,
    GeminiConfigurationError,
    GeminiExtractionError,
    SupabaseConfigurationError,
    SupabasePersistenceError,
)

router = APIRouter(prefix="/briefs", tags=["briefs"])


@router.post(
    "/generate",
    response_model=GenerateBriefResponse,
    status_code=status.HTTP_200_OK,
)
def generate_brief(payload: GenerateBriefRequest) -> GenerateBriefResponse:
    """Extract a structured, quote-verified project brief from raw client text.

    Automatically persists the brief to Supabase when configured. If Supabase is
    unconfigured or temporarily unavailable, extraction still succeeds and
    returns ``saved: false`` with a non-sensitive ``save_error`` message so the
    user can retry saving later.
    """
    try:
        extracted, model_used = extract_brief_with_gemini(
            payload.raw_request,
            project_hint=payload.project_hint,
        )
    except GeminiConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except GeminiExtractionError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    brief, verification_summary = verify_brief_quotes(
        raw_request=payload.raw_request,
        extracted=extracted,
    )

    generated_at = datetime.now(timezone.utc)
    stored_id: UUID | None = None
    saved = False
    save_error: str | None = None
    brief_status = "draft"
    created_at: datetime | None = None
    updated_at: datetime | None = None

    try:
        stored = create_brief(
            raw_request=payload.raw_request,
            project_hint=payload.project_hint,
            original_brief=brief,
            brief_data=brief,
            verification_summary=verification_summary,
            model_used=model_used,
            status="draft",
        )
        stored_id = stored.id
        saved = True
        brief_status = stored.status
        created_at = stored.created_at
        updated_at = stored.updated_at
    except (SupabaseConfigurationError, SupabasePersistenceError) as exc:
        save_error = str(exc)

    return GenerateBriefResponse(
        raw_request=payload.raw_request,
        brief=brief,
        verification_summary=verification_summary,
        model_used=model_used,
        generated_at=generated_at,
        id=stored_id,
        saved=saved,
        save_error=save_error,
        status=brief_status,
        created_at=created_at,
        updated_at=updated_at,
    )


@router.get(
    "",
    response_model=ListBriefsResponse,
    status_code=status.HTTP_200_OK,
)
def get_saved_briefs(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> ListBriefsResponse:
    """List saved project briefs ordered by most recently updated."""
    try:
        items, total = list_briefs(limit=limit, offset=offset)
    except SupabaseConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except SupabasePersistenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    return ListBriefsResponse(items=items, total=total)


@router.post(
    "",
    response_model=StoredBrief,
    status_code=status.HTTP_201_CREATED,
)
def save_brief(payload: SaveBriefRequest) -> StoredBrief:
    """Explicitly save a generated brief (e.g., Retry Save after a transient DB error)."""
    try:
        return create_brief(
            raw_request=payload.raw_request,
            project_hint=payload.project_hint,
            original_brief=payload.original_brief,
            brief_data=payload.brief_data,
            verification_summary=payload.verification_summary,
            model_used=payload.model_used,
            status=payload.status,
        )
    except SupabaseConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except SupabasePersistenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc


@router.get(
    "/{brief_id}",
    response_model=StoredBrief,
    status_code=status.HTTP_200_OK,
)
def get_saved_brief(brief_id: UUID) -> StoredBrief:
    """Fetch a single saved brief by UUID."""
    try:
        return get_brief_by_id(brief_id)
    except BriefNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except SupabaseConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except SupabasePersistenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc


@router.patch(
    "/{brief_id}",
    response_model=StoredBrief,
    status_code=status.HTTP_200_OK,
)
def patch_saved_brief(brief_id: UUID, payload: UpdateBriefRequest) -> StoredBrief:
    """Save edited brief content, title, or status without altering original_brief."""
    if payload.brief_data is None and payload.title is None and payload.status is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide at least one field to update (title, brief_data, or status).",
        )

    try:
        return update_brief(
            brief_id,
            brief_data=payload.brief_data,
            title=payload.title,
            status=payload.status,
        )
    except BriefNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except SupabaseConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except SupabasePersistenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc


@router.delete(
    "/{brief_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_saved_brief(brief_id: UUID) -> Response:
    """Delete a saved brief by UUID."""
    try:
        delete_brief(brief_id)
    except BriefNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(exc),
        ) from exc
    except SupabaseConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except SupabasePersistenceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
