"""Unit tests for the Supabase persistence service (injected fake client)."""

from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import UUID

import pytest

from app.config import Settings
from app.schemas.brief import ProjectBriefData, VerificationSummary
from app.services.supabase_service import (
    create_brief,
    delete_brief,
    get_brief_by_id,
    list_briefs,
    update_brief,
)
from app.utils.errors import (
    BriefNotFoundError,
    SupabaseConfigurationError,
    SupabasePersistenceError,
)

SAMPLE_ID = UUID("11111111-2222-3333-4444-555555555555")
NOW_ISO = datetime(2026, 12, 25, 16, 0, 0, tzinfo=timezone.utc).isoformat()


def _sample_brief(title: str = "Coffee Roastery Portal") -> ProjectBriefData:
    return ProjectBriefData(
        title=title,
        summary="Online catalog and monthly coffee subscriptions.",
        confirmed_requirements=[],
        unclear_requirements=[],
        missing_requirements=[],
        deliverables=[],
        clarification_questions=[],
    )


def _sample_summary() -> VerificationSummary:
    return VerificationSummary(
        total_quotes=0,
        verified_quotes=0,
        unverified_quotes=0,
        demoted_to_unclear=0,
    )


def _sample_row(title: str = "Coffee Roastery Portal") -> dict:
    brief = _sample_brief(title).model_dump(mode="json")
    return {
        "id": str(SAMPLE_ID),
        "title": title,
        "project_hint": "Coffee",
        "raw_request": "We need a specialty coffee roastery subscription storefront.",
        "original_brief": brief,
        "brief_data": brief,
        "verification_summary": _sample_summary().model_dump(mode="json"),
        "model_used": "gemini-3.5-flash-lite",
        "status": "draft",
        "created_at": NOW_ISO,
        "updated_at": NOW_ISO,
    }


class _FakeQuery:
    def __init__(self, data=None, count=None, error: Exception | None = None) -> None:
        self._data = data if data is not None else []
        self._count = count
        self._error = error
        self.calls: list[tuple[str, tuple, dict]] = []

    def insert(self, payload):
        self.calls.append(("insert", (payload,), {}))
        return self

    def select(self, *args, **kwargs):
        self.calls.append(("select", args, kwargs))
        return self

    def update(self, payload):
        self.calls.append(("update", (payload,), {}))
        return self

    def delete(self):
        self.calls.append(("delete", (), {}))
        return self

    def order(self, *args, **kwargs):
        self.calls.append(("order", args, kwargs))
        return self

    def range(self, *args, **kwargs):
        self.calls.append(("range", args, kwargs))
        return self

    def eq(self, *args, **kwargs):
        self.calls.append(("eq", args, kwargs))
        return self

    def limit(self, *args, **kwargs):
        self.calls.append(("limit", args, kwargs))
        return self

    def execute(self):
        if self._error is not None:
            raise self._error
        return SimpleNamespace(data=self._data, count=self._count)


class _FakeSupabaseClient:
    def __init__(self, query: _FakeQuery) -> None:
        self._query = query
        self.tables: list[str] = []

    def table(self, name: str):
        self.tables.append(name)
        return self._query


def test_missing_supabase_env_raises_configuration_error() -> None:
    settings = Settings(supabase_url="", supabase_service_role_key="")
    with pytest.raises(SupabaseConfigurationError, match="Supabase is not configured"):
        list_briefs(settings=settings)


def test_invalid_supabase_url_raises_configuration_error() -> None:
    settings = Settings(
        supabase_url="not-a-valid-url",
        supabase_service_role_key="fake-role-key",
    )
    with pytest.raises(SupabaseConfigurationError, match="SUPABASE_URL"):
        list_briefs(settings=settings)


def test_create_brief_persists_original_and_working_copy() -> None:
    query = _FakeQuery(data=[_sample_row()])
    client = _FakeSupabaseClient(query)
    brief = _sample_brief()

    stored = create_brief(
        raw_request="We need a specialty coffee roastery subscription storefront.",
        project_hint="Coffee",
        original_brief=brief,
        brief_data=brief,
        verification_summary=_sample_summary(),
        model_used="gemini-3.5-flash-lite",
        client=client,
    )

    assert stored.id == SAMPLE_ID
    assert stored.title == "Coffee Roastery Portal"
    assert client.tables == ["briefs"]
    op, args, _ = query.calls[0]
    assert op == "insert"
    assert args[0]["original_brief"] == args[0]["brief_data"]
    assert args[0]["status"] == "draft"


def test_list_briefs_returns_summaries_and_exact_count() -> None:
    query = _FakeQuery(data=[_sample_row()], count=1)
    client = _FakeSupabaseClient(query)

    items, total = list_briefs(limit=20, offset=0, client=client)

    assert total == 1
    assert len(items) == 1
    assert items[0].id == SAMPLE_ID
    assert items[0].counts.confirmed == 0


def test_get_brief_not_found_raises() -> None:
    client = _FakeSupabaseClient(_FakeQuery(data=[]))
    with pytest.raises(BriefNotFoundError):
        get_brief_by_id(SAMPLE_ID, client=client)


def test_update_brief_never_writes_raw_request_or_original_brief() -> None:
    query = _FakeQuery(data=[_sample_row(title="Updated Title")])
    client = _FakeSupabaseClient(query)

    updated = update_brief(
        SAMPLE_ID,
        brief_data=_sample_brief(title="Updated Title"),
        status="reviewed",
        client=client,
    )

    assert updated.title == "Updated Title"
    op, args, _ = query.calls[0]
    assert op == "update"
    assert "raw_request" not in args[0]
    assert "original_brief" not in args[0]
    assert args[0]["title"] == "Updated Title"
    assert args[0]["status"] == "reviewed"


def test_delete_brief_not_found_raises() -> None:
    client = _FakeSupabaseClient(_FakeQuery(data=[]))
    with pytest.raises(BriefNotFoundError):
        delete_brief(SAMPLE_ID, client=client)


def test_upstream_exception_is_wrapped_without_leaking_service_key() -> None:
    secret = "SERVICE_ROLE_SECRET_99999"
    settings = Settings(
        supabase_url="https://example.supabase.co",
        supabase_service_role_key=secret,
    )
    client = _FakeSupabaseClient(_FakeQuery(error=RuntimeError(f"boom {secret}")))

    with pytest.raises(SupabasePersistenceError) as exc_info:
        list_briefs(settings=settings, client=client)

    assert secret not in str(exc_info.value)
    assert "RuntimeError" in str(exc_info.value)
