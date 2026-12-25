"""Deterministic verification of model-extracted evidence quotes.

Every quote returned by the LLM is checked strictly against the original
``raw_request`` string so the API never presents paraphrased or fabricated
text as verified evidence.
"""

from __future__ import annotations

import re

from app.schemas.brief import (
    ClarificationQuestion,
    ConfirmedRequirement,
    Deliverable,
    EvidenceQuote,
    ProjectBriefData,
    RawExtractedBrief,
    UnclearRequirement,
    VerificationSummary,
)

_WHITESPACE_RUN_RE = re.compile(r"\s+")


def _build_whitespace_normalized_map(text: str) -> tuple[str, list[int], list[int]]:
    """Collapse whitespace runs into single spaces while mapping back to original spans.

    Returns ``(normalized_text, orig_starts, orig_ends)`` where each index ``i``
    in ``normalized_text`` corresponds to the character slice
    ``text[orig_starts[i]:orig_ends[i]]`` in the original input.
    """
    normalized_chars: list[str] = []
    orig_starts: list[int] = []
    orig_ends: list[int] = []

    i = 0
    length = len(text)
    pending_space_start: int | None = None
    pending_space_end: int | None = None

    while i < length:
        if text[i].isspace():
            if pending_space_start is None:
                pending_space_start = i
            pending_space_end = i + 1
            i += 1
            continue

        # Flush a single collapsed space only between non-whitespace tokens
        if pending_space_start is not None and normalized_chars:
            normalized_chars.append(" ")
            orig_starts.append(pending_space_start)
            orig_ends.append(pending_space_end if pending_space_end is not None else pending_space_start + 1)

        pending_space_start = None
        pending_space_end = None

        normalized_chars.append(text[i].lower())
        orig_starts.append(i)
        orig_ends.append(i + 1)
        i += 1

    return "".join(normalized_chars), orig_starts, orig_ends


def _normalize_quote(quote: str) -> str:
    return _WHITESPACE_RUN_RE.sub(" ", quote.strip()).lower()


def verify_evidence_quote(raw_request: str, quote: str) -> EvidenceQuote:
    """Verify a single quote string against ``raw_request``.

    Matching order (first match wins):
    1. ``exact`` — literal substring match.
    2. ``case_insensitive`` — case-insensitive match preserving original slice.
    3. ``whitespace_normalized`` — collapsed whitespace + case-insensitive match,
       mapped back to exact character offsets in ``raw_request``.
    4. ``unverified`` — returned whenever the quote is empty/whitespace or cannot
       be matched inside ``raw_request``. Never invents offsets.
    """
    if not quote or not quote.strip() or not raw_request:
        return EvidenceQuote(
            quote=quote,
            verified=False,
            match_type="unverified",
            matched_text=None,
            start_index=None,
            end_index=None,
        )

    # 1. Exact literal match
    exact_idx = raw_request.find(quote)
    if exact_idx != -1:
        end_idx = exact_idx + len(quote)
        return EvidenceQuote(
            quote=quote,
            verified=True,
            match_type="exact",
            matched_text=raw_request[exact_idx:end_idx],
            start_index=exact_idx,
            end_index=end_idx,
        )

    # 2. Case-insensitive match (only if lowercasing preserves 1:1 length)
    raw_lower = raw_request.lower()
    quote_lower = quote.lower()
    if len(raw_lower) == len(raw_request) and len(quote_lower) == len(quote):
        ci_idx = raw_lower.find(quote_lower)
        if ci_idx != -1:
            end_idx = ci_idx + len(quote)
            return EvidenceQuote(
                quote=quote,
                verified=True,
                match_type="case_insensitive",
                matched_text=raw_request[ci_idx:end_idx],
                start_index=ci_idx,
                end_index=end_idx,
            )

    # 3. Whitespace-normalized + case-insensitive match mapped to exact original offsets
    norm_quote = _normalize_quote(quote)
    if norm_quote:
        norm_text, orig_starts, orig_ends = _build_whitespace_normalized_map(raw_request)
        norm_idx = norm_text.find(norm_quote)
        if norm_idx != -1:
            last_char_idx = norm_idx + len(norm_quote) - 1
            start_idx = orig_starts[norm_idx]
            end_idx = orig_ends[last_char_idx]
            return EvidenceQuote(
                quote=quote,
                verified=True,
                match_type="whitespace_normalized",
                matched_text=raw_request[start_idx:end_idx],
                start_index=start_idx,
                end_index=end_idx,
            )

    # 4. No match — mark explicitly unverified with null offsets
    return EvidenceQuote(
        quote=quote,
        verified=False,
        match_type="unverified",
        matched_text=None,
        start_index=None,
        end_index=None,
    )


def verify_brief_quotes(
    raw_request: str,
    extracted: RawExtractedBrief,
) -> tuple[ProjectBriefData, VerificationSummary]:
    """Attach deterministic evidence verification to every extracted requirement."""
    confirmed: list[ConfirmedRequirement] = []
    unclear: list[UnclearRequirement] = []
    verified_count = 0
    unverified_count = 0
    demoted_count = 0

    for item in extracted.confirmed_requirements:
        evidence = verify_evidence_quote(raw_request, item.evidence_quote)
        if evidence.verified:
            verified_count += 1
            confirmed.append(
                ConfirmedRequirement(
                    id=item.id,
                    title=item.title,
                    description=item.description,
                    category=item.category,
                    evidence=evidence,
                )
            )
        else:
            # Never leave an unsupported/unverified claim in confirmed_requirements.
            unverified_count += 1
            demoted_count += 1
            unclear.append(
                UnclearRequirement(
                    id=item.id,
                    topic=item.title,
                    reason=(
                        f"{item.description} "
                        "(Demoted from confirmed: supporting evidence quote could not "
                        "be verified against the original client request.)"
                    ).strip(),
                    evidence=evidence,
                )
            )

    for item in extracted.unclear_requirements:
        evidence = verify_evidence_quote(raw_request, item.evidence_quote)
        if evidence.verified:
            verified_count += 1
        else:
            unverified_count += 1
        unclear.append(
            UnclearRequirement(
                id=item.id,
                topic=item.topic,
                reason=item.reason,
                evidence=evidence,
            )
        )

    deliverables = [
        Deliverable(
            id=item.id,
            title=item.title,
            description=item.description,
            status="pending",
            linked_requirement_ids=list(item.linked_requirement_ids),
            is_custom=False,
        )
        for item in extracted.deliverables
    ]

    questions = [
        ClarificationQuestion(
            id=item.id,
            question=item.question,
            priority=item.priority,
            related_gap_id=item.related_gap_id,
            why_it_matters=item.why_it_matters,
            answer="",
        )
        for item in extracted.clarification_questions
    ]

    brief = ProjectBriefData(
        title=extracted.title,
        summary=extracted.summary,
        confirmed_requirements=confirmed,
        unclear_requirements=unclear,
        missing_requirements=list(extracted.missing_requirements),
        deliverables=deliverables,
        clarification_questions=questions,
    )

    summary = VerificationSummary(
        total_quotes=verified_count + unverified_count,
        verified_quotes=verified_count,
        unverified_quotes=unverified_count,
        demoted_to_unclear=demoted_count,
    )
    return brief, summary
