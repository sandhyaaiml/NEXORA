"""Pydantic schemas for AI project brief extraction and verified API responses."""

from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

RequirementCategory = Literal[
    "functional",
    "non_functional",
    "design",
    "technical",
    "content",
    "timeline",
    "budget",
    "integration",
    "compliance",
    "other",
]

PriorityLevel = Literal["high", "medium", "low"]

DeliverableStatus = Literal["pending", "in_progress", "completed"]

BriefStatus = Literal["draft", "reviewed"]

MatchType = Literal["exact", "case_insensitive", "whitespace_normalized", "unverified"]


# ---------------------------------------------------------------------------
# Raw LLM output schemas (passed as response_schema to Gemini)
# Gemini must NOT self-report verification flags or character offsets.
# ---------------------------------------------------------------------------


class RawConfirmedRequirement(BaseModel):
    id: str = Field(
        ...,
        description="Short unique ID such as REQ-1, REQ-2.",
    )
    title: str = Field(..., description="Concise requirement title.")
    description: str = Field(..., description="Clear summary of what is explicitly requested.")
    category: RequirementCategory = Field(
        default="functional",
        description="Requirement category.",
    )
    evidence_quote: str = Field(
        ...,
        description=(
            "Exact verbatim substring copied character-for-character from the client request. "
            "Do not paraphrase or combine non-contiguous sentences."
        ),
    )


class RawUnclearRequirement(BaseModel):
    id: str = Field(
        ...,
        description="Short unique ID such as UNC-1, UNC-2.",
    )
    topic: str = Field(..., description="Topic or feature that is vague or ambiguous.")
    reason: str = Field(
        ...,
        description="Why this statement is unclear, incomplete, or open to interpretation.",
    )
    evidence_quote: str = Field(
        ...,
        description=(
            "Exact verbatim substring from the client request showing the vague wording. "
            "Do not paraphrase."
        ),
    )


class MissingRequirement(BaseModel):
    id: str = Field(
        ...,
        description="Short unique ID such as MIS-1, MIS-2.",
    )
    area: str = Field(
        ...,
        description=(
            "Missing brief dimension (e.g., Timeline, Budget, Target Audience, "
            "Success Metrics, Hosting, Integrations, Approvals, Security/Compliance)."
        ),
    )
    description: str = Field(
        ...,
        description="What information is missing from the original client request.",
    )
    impact: str = Field(
        ...,
        description="Why missing this detail creates scope, delivery, or cost risk.",
    )
    priority: PriorityLevel = Field(default="medium")


class RawDeliverable(BaseModel):
    id: str = Field(
        ...,
        description="Short unique ID such as DEL-1, DEL-2.",
    )
    title: str = Field(..., description="Actionable deliverable name.")
    description: str = Field(..., description="Concrete output expected for this deliverable.")
    linked_requirement_ids: list[str] = Field(
        default_factory=list,
        description="IDs from confirmed_requirements or unclear_requirements this deliverable supports.",
    )


class RawClarificationQuestion(BaseModel):
    id: str = Field(
        ...,
        description="Short unique ID such as Q-1, Q-2.",
    )
    question: str = Field(..., description="Direct, polite question to send to the client.")
    priority: PriorityLevel = Field(default="medium")
    related_gap_id: str | None = Field(
        default=None,
        description="Optional ID of the related unclear or missing requirement (e.g., UNC-1, MIS-2).",
    )
    why_it_matters: str = Field(
        ...,
        description="Brief explanation of how the answer affects scope, design, timeline, or estimate.",
    )


class RawExtractedBrief(BaseModel):
    """Structured JSON schema returned directly by Gemini."""

    title: str = Field(..., description="Short, descriptive project title.")
    summary: str = Field(
        ...,
        description="Concise 2-4 sentence overview based strictly on the client request.",
    )
    confirmed_requirements: list[RawConfirmedRequirement] = Field(default_factory=list)
    unclear_requirements: list[RawUnclearRequirement] = Field(default_factory=list)
    missing_requirements: list[MissingRequirement] = Field(default_factory=list)
    deliverables: list[RawDeliverable] = Field(default_factory=list)
    clarification_questions: list[RawClarificationQuestion] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Verified domain & API schemas (returned by FastAPI after deterministic checks)
# ---------------------------------------------------------------------------


class EvidenceQuote(BaseModel):
    """A quote paired with deterministic verification metadata against raw_request."""

    quote: str = Field(..., description="The exact quote string returned by the model.")
    verified: bool = Field(
        ...,
        description="True only when deterministically matched inside the original request.",
    )
    match_type: MatchType = Field(
        ...,
        description="How the quote matched the original text, or 'unverified'.",
    )
    matched_text: str | None = Field(
        default=None,
        description="Exact substring slice raw_request[start_index:end_index] when verified.",
    )
    start_index: int | None = Field(
        default=None,
        ge=0,
        description="Inclusive 0-based character offset in raw_request when verified.",
    )
    end_index: int | None = Field(
        default=None,
        ge=0,
        description="Exclusive 0-based character offset in raw_request when verified.",
    )


class ConfirmedRequirement(BaseModel):
    id: str
    title: str
    description: str
    category: RequirementCategory
    evidence: EvidenceQuote
    manually_added: bool = False


class UnclearRequirement(BaseModel):
    id: str
    topic: str
    reason: str
    evidence: EvidenceQuote
    manually_added: bool = False


class Deliverable(BaseModel):
    id: str
    title: str
    description: str
    status: DeliverableStatus = "pending"
    linked_requirement_ids: list[str] = Field(default_factory=list)
    is_custom: bool = False


class ClarificationQuestion(BaseModel):
    id: str
    question: str
    priority: PriorityLevel
    related_gap_id: str | None = None
    why_it_matters: str
    answer: str = ""


class VerificationSummary(BaseModel):
    total_quotes: int = Field(..., ge=0)
    verified_quotes: int = Field(..., ge=0)
    unverified_quotes: int = Field(..., ge=0)
    demoted_to_unclear: int = Field(
        default=0,
        ge=0,
        description=(
            "Count of model-proposed confirmed requirements moved to "
            "unclear_requirements because their quote could not be verified."
        ),
    )


class ProjectBriefData(BaseModel):
    title: str
    summary: str
    confirmed_requirements: list[ConfirmedRequirement] = Field(default_factory=list)
    unclear_requirements: list[UnclearRequirement] = Field(default_factory=list)
    missing_requirements: list[MissingRequirement] = Field(default_factory=list)
    deliverables: list[Deliverable] = Field(default_factory=list)
    clarification_questions: list[ClarificationQuestion] = Field(default_factory=list)


class GenerateBriefRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=False)

    raw_request: str = Field(
        ...,
        min_length=20,
        max_length=50000,
        description="Unstructured client project request text.",
    )
    project_hint: str | None = Field(
        default=None,
        max_length=200,
        description="Optional brief context such as project type or client name.",
    )

    @field_validator("raw_request")
    @classmethod
    def reject_blank_request(cls, value: str) -> str:
        # Preserve original character indices (do NOT strip leading/trailing chars),
        # only reject requests that contain fewer than 20 non-whitespace characters.
        if len(value.strip()) < 20:
            raise ValueError(
                "Client request must contain at least 20 non-whitespace characters."
            )
        return value

    @field_validator("project_hint")
    @classmethod
    def normalize_hint(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class GenerateBriefResponse(BaseModel):
    raw_request: str
    brief: ProjectBriefData
    verification_summary: VerificationSummary
    model_used: str
    generated_at: datetime
    # Persistence metadata (auto-save to Supabase when configured)
    id: UUID | None = None
    saved: bool = False
    save_error: str | None = None
    status: BriefStatus = "draft"
    created_at: datetime | None = None
    updated_at: datetime | None = None


# ---------------------------------------------------------------------------
# Supabase persistence & CRUD schemas
# ---------------------------------------------------------------------------


class StoredBriefCounts(BaseModel):
    confirmed: int = Field(default=0, ge=0)
    unclear: int = Field(default=0, ge=0)
    missing: int = Field(default=0, ge=0)
    deliverables: int = Field(default=0, ge=0)
    questions: int = Field(default=0, ge=0)


class StoredBriefSummary(BaseModel):
    id: UUID
    title: str
    summary: str
    project_hint: str | None = None
    status: BriefStatus = "draft"
    model_used: str
    verification_summary: VerificationSummary
    counts: StoredBriefCounts
    created_at: datetime
    updated_at: datetime


class StoredBrief(BaseModel):
    id: UUID
    title: str
    project_hint: str | None = None
    raw_request: str
    original_brief: ProjectBriefData
    brief_data: ProjectBriefData
    verification_summary: VerificationSummary
    model_used: str
    status: BriefStatus = "draft"
    created_at: datetime
    updated_at: datetime


class ListBriefsResponse(BaseModel):
    items: list[StoredBriefSummary] = Field(default_factory=list)
    total: int = Field(default=0, ge=0)


class SaveBriefRequest(BaseModel):
    """Explicit save / retry-save request payload."""

    model_config = ConfigDict(str_strip_whitespace=False)

    raw_request: str = Field(..., min_length=20, max_length=50000)
    project_hint: str | None = Field(default=None, max_length=200)
    original_brief: ProjectBriefData
    brief_data: ProjectBriefData
    verification_summary: VerificationSummary
    model_used: str = Field(..., min_length=1, max_length=120)
    status: BriefStatus = "draft"

    @field_validator("raw_request")
    @classmethod
    def reject_blank_request(cls, value: str) -> str:
        if len(value.strip()) < 20:
            raise ValueError(
                "Client request must contain at least 20 non-whitespace characters."
            )
        return value


class UpdateBriefRequest(BaseModel):
    """Update editable fields of a persisted brief.

    raw_request and original_brief are intentionally excluded so they remain immutable.
    """

    title: str | None = Field(default=None, min_length=1, max_length=250)
    brief_data: ProjectBriefData | None = None
    status: BriefStatus | None = None

    @field_validator("title")
    @classmethod
    def reject_blank_title(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Brief title cannot be blank.")
        return cleaned
