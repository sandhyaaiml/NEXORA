"""Supabase persistence service for BriefReady project briefs.

All database access occurs strictly server-side using SUPABASE_SERVICE_ROLE_KEY
from backend/.env. Secrets are never returned or logged.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import ValidationError

from app.config import Settings, get_settings
from app.schemas.brief import (
    BriefStatus,
    ProjectBriefData,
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

logger = logging.getLogger(__name__)

BRIEFS_TABLE = "briefs"


def _scrub_secret(message: str, secret: str) -> str:
    if secret and secret in message:
        return message.replace(secret, "[REDACTED]")
    return message


def _create_supabase_client(url: str, service_role_key: str) -> Any:
    """Lazily import and create the official Supabase client."""
    try:
        from supabase import create_client
    except ImportError as exc:
        raise SupabaseConfigurationError(
            "The 'supabase' Python SDK is not installed in the backend environment."
        ) from exc
    return create_client(url, service_role_key)


def _get_client(
    settings: Settings | None = None,
    client: Any | None = None,
) -> tuple[Any, str]:
    """Return ``(supabase_client, secret_to_scrub)`` or raise configuration error."""
    active_settings = settings or get_settings()
    if client is not None:
        return client, active_settings.supabase_service_role_key

    if not active_settings.supabase_configured:
        raise SupabaseConfigurationError(
            "Supabase is not configured. Set SUPABASE_URL and "
            "SUPABASE_SERVICE_ROLE_KEY in backend/.env."
        )

    url = active_settings.supabase_url.strip()
    if not url.startswith("https://") and not url.startswith("http://"):
        raise SupabaseConfigurationError(
            "SUPABASE_URL must start with https:// (or http:// for local Supabase)."
        )

    try:
        created = _create_supabase_client(
            url,
            active_settings.supabase_service_role_key.strip(),
        )
    except SupabaseConfigurationError:
        raise
    except Exception as exc:
        logger.warning("Failed to initialize Supabase client (%s)", type(exc).__name__)
        raise SupabaseConfigurationError(
            f"Could not initialize Supabase client ({type(exc).__name__}). "
            "Check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
        ) from exc

    return created, active_settings.supabase_service_role_key


def _parse_stored_brief(row: dict[str, Any]) -> StoredBrief:
    """Validate and convert a raw database row into ``StoredBrief``."""
    try:
        return StoredBrief(
            id=row["id"],
            title=row["title"],
            project_hint=row.get("project_hint"),
            raw_request=row["raw_request"],
            original_brief=ProjectBriefData.model_validate(row["original_brief"]),
            brief_data=ProjectBriefData.model_validate(row["brief_data"]),
            verification_summary=VerificationSummary.model_validate(
                row["verification_summary"]
            ),
            model_used=row["model_used"],
            status=row.get("status", "draft"),
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
    except (KeyError, ValidationError, ValueError) as exc:
        logger.warning("Stored brief row failed validation (%s)", type(exc).__name__)
        raise SupabasePersistenceError(
            "Stored brief data in Supabase did not match the expected schema."
        ) from exc


def _parse_stored_summary(row: dict[str, Any]) -> StoredBriefSummary:
    """Convert a database row into a lightweight Dashboard summary card."""
    try:
        brief_dict = row.get("brief_data") or {}
        if not isinstance(brief_dict, dict):
            brief_dict = {}
        verification = VerificationSummary.model_validate(
            row.get("verification_summary") or {
                "total_quotes": 0,
                "verified_quotes": 0,
                "unverified_quotes": 0,
                "demoted_to_unclear": 0,
            }
        )
        counts = StoredBriefCounts(
            confirmed=len(brief_dict.get("confirmed_requirements") or []),
            unclear=len(brief_dict.get("unclear_requirements") or []),
            missing=len(brief_dict.get("missing_requirements") or []),
            deliverables=len(brief_dict.get("deliverables") or []),
            questions=len(brief_dict.get("clarification_questions") or []),
        )
        return StoredBriefSummary(
            id=row["id"],
            title=row["title"],
            summary=str(brief_dict.get("summary") or ""),
            project_hint=row.get("project_hint"),
            status=row.get("status", "draft"),
            model_used=row["model_used"],
            verification_summary=verification,
            counts=counts,
            created_at=row["created_at"],
            updated_at=row["updated_at"],
        )
    except (KeyError, ValidationError, ValueError) as exc:
        logger.warning("Summary row failed validation (%s)", type(exc).__name__)
        raise SupabasePersistenceError(
            "Stored brief summary in Supabase did not match the expected schema."
        ) from exc


def create_brief(
    *,
    raw_request: str,
    original_brief: ProjectBriefData,
    brief_data: ProjectBriefData,
    verification_summary: VerificationSummary,
    model_used: str,
    project_hint: str | None = None,
    status: BriefStatus = "draft",
    settings: Settings | None = None,
    client: Any | None = None,
) -> StoredBrief:
    """Insert a new brief row into ``public.briefs`` and return the stored record."""
    active_client, secret = _get_client(settings=settings, client=client)

    title = (brief_data.title or original_brief.title or "Untitled Project Brief").strip()
    if len(title) > 250:
        title = title[:250]

    record = {
        "title": title,
        "project_hint": project_hint.strip()[:200] if project_hint else None,
        "raw_request": raw_request,
        "original_brief": original_brief.model_dump(mode="json"),
        "brief_data": brief_data.model_dump(mode="json"),
        "verification_summary": verification_summary.model_dump(mode="json"),
        "model_used": model_used.strip() or "unknown",
        "status": status,
    }

    try:
        response = active_client.table(BRIEFS_TABLE).insert(record).execute()
    except Exception as exc:
        err_msg = _scrub_secret(type(exc).__name__, secret)
        logger.warning("Supabase insert failed (%s)", err_msg)
        raise SupabasePersistenceError(
            f"Failed to save brief to Supabase ({err_msg})."
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise SupabasePersistenceError("Supabase insert returned no record.")
    return _parse_stored_brief(rows[0])


def list_briefs(
    *,
    limit: int = 50,
    offset: int = 0,
    settings: Settings | None = None,
    client: Any | None = None,
) -> tuple[list[StoredBriefSummary], int]:
    """List saved briefs ordered by newest update first."""
    active_client, secret = _get_client(settings=settings, client=client)
    safe_limit = max(1, min(limit, 100))
    safe_offset = max(0, offset)

    try:
        response = (
            active_client.table(BRIEFS_TABLE)
            .select(
                "id,title,project_hint,status,model_used,verification_summary,"
                "brief_data,created_at,updated_at",
                count="exact",
            )
            .order("updated_at", desc=True)
            .range(safe_offset, safe_offset + safe_limit - 1)
            .execute()
        )
    except Exception as exc:
        err_msg = _scrub_secret(type(exc).__name__, secret)
        logger.warning("Supabase list failed (%s)", err_msg)
        raise SupabasePersistenceError(
            f"Failed to load saved briefs from Supabase ({err_msg})."
        ) from exc

    rows = getattr(response, "data", None) or []
    items = [_parse_stored_summary(row) for row in rows]
    total = getattr(response, "count", None)
    if not isinstance(total, int):
        total = len(items)
    return items, total


def get_brief_by_id(
    brief_id: UUID,
    *,
    settings: Settings | None = None,
    client: Any | None = None,
) -> StoredBrief:
    """Fetch a single saved brief by UUID."""
    active_client, secret = _get_client(settings=settings, client=client)

    try:
        response = (
            active_client.table(BRIEFS_TABLE)
            .select("*")
            .eq("id", str(brief_id))
            .limit(1)
            .execute()
        )
    except Exception as exc:
        err_msg = _scrub_secret(type(exc).__name__, secret)
        logger.warning("Supabase fetch failed (%s)", err_msg)
        raise SupabasePersistenceError(
            f"Failed to fetch brief from Supabase ({err_msg})."
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise BriefNotFoundError(f"Brief '{brief_id}' was not found.")
    return _parse_stored_brief(rows[0])


def update_brief(
    brief_id: UUID,
    *,
    brief_data: ProjectBriefData | None = None,
    title: str | None = None,
    status: BriefStatus | None = None,
    settings: Settings | None = None,
    client: Any | None = None,
) -> StoredBrief:
    """Update editable fields of a saved brief.

    ``raw_request`` and ``original_brief`` are intentionally immutable so Scope
    Comparison and evidence offsets stay accurate after edits and refreshes.
    """
    active_client, secret = _get_client(settings=settings, client=client)

    updates: dict[str, Any] = {}
    if brief_data is not None:
        updates["brief_data"] = brief_data.model_dump(mode="json")
        if title is None and brief_data.title.strip():
            updates["title"] = brief_data.title.strip()[:250]
    if title is not None:
        cleaned = title.strip()
        if not cleaned:
            raise SupabasePersistenceError("Brief title cannot be blank.")
        updates["title"] = cleaned[:250]
    if status is not None:
        updates["status"] = status

    if not updates:
        return get_brief_by_id(brief_id, settings=settings, client=active_client)

    try:
        response = (
            active_client.table(BRIEFS_TABLE)
            .update(updates)
            .eq("id", str(brief_id))
            .execute()
        )
    except Exception as exc:
        err_msg = _scrub_secret(type(exc).__name__, secret)
        logger.warning("Supabase update failed (%s)", err_msg)
        raise SupabasePersistenceError(
            f"Failed to update brief in Supabase ({err_msg})."
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise BriefNotFoundError(f"Brief '{brief_id}' was not found.")
    return _parse_stored_brief(rows[0])


def delete_brief(
    brief_id: UUID,
    *,
    settings: Settings | None = None,
    client: Any | None = None,
) -> datetime | None:
    """Delete a saved brief by UUID. Raises ``BriefNotFoundError`` if missing."""
    active_client, secret = _get_client(settings=settings, client=client)

    try:
        response = (
            active_client.table(BRIEFS_TABLE)
            .delete()
            .eq("id", str(brief_id))
            .execute()
        )
    except Exception as exc:
        err_msg = _scrub_secret(type(exc).__name__, secret)
        logger.warning("Supabase delete failed (%s)", err_msg)
        raise SupabasePersistenceError(
            f"Failed to delete brief from Supabase ({err_msg})."
        ) from exc

    rows = getattr(response, "data", None) or []
    if not rows:
        raise BriefNotFoundError(f"Brief '{brief_id}' was not found.")
    return None
