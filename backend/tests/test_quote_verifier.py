"""Unit tests for deterministic evidence quote verification."""

from app.schemas.brief import (
    MissingRequirement,
    RawClarificationQuestion,
    RawConfirmedRequirement,
    RawDeliverable,
    RawExtractedBrief,
    RawUnclearRequirement,
)
from app.services.quote_verifier import verify_brief_quotes, verify_evidence_quote


def test_exact_match_returns_exact_offsets() -> None:
    raw = "We need a responsive booking portal with Stripe payments and email reminders."
    quote = "responsive booking portal with Stripe payments"

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "exact"
    assert result.start_index is not None
    assert result.end_index is not None
    assert raw[result.start_index : result.end_index] == quote
    assert result.matched_text == quote


def test_case_insensitive_match_preserves_original_slice() -> None:
    raw = "The app MUST support Role-Based Access Control (Admin & Staff)."
    quote = "role-based access control (admin & staff)"

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "case_insensitive"
    assert result.start_index is not None
    assert result.end_index is not None
    assert result.matched_text == "Role-Based Access Control (Admin & Staff)"
    assert raw[result.start_index : result.end_index] == result.matched_text


def test_whitespace_normalized_match_maps_back_to_exact_multiline_span() -> None:
    raw = "  Intro line.\n\nWe need   automated\n   weekly   PDF\treports for managers.\nDone."
    quote = "automated weekly PDF reports"

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "whitespace_normalized"
    assert result.start_index is not None
    assert result.end_index is not None
    assert result.matched_text == "automated\n   weekly   PDF\treports"
    assert raw[result.start_index : result.end_index] == result.matched_text


def test_whitespace_normalized_handles_leading_and_trailing_spaces_in_quote() -> None:
    raw = "Please include CSV export for all transactions."
    quote = "   CSV   export   "

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "whitespace_normalized"
    assert result.matched_text == "CSV export"
    assert raw[result.start_index : result.end_index] == "CSV export"


def test_paraphrased_or_fabricated_quote_is_marked_unverified() -> None:
    raw = "We want customers to schedule appointments online and get SMS alerts."
    quote = "Clients require an online booking calendar with text notifications."

    result = verify_evidence_quote(raw, quote)

    assert result.verified is False
    assert result.match_type == "unverified"
    assert result.matched_text is None
    assert result.start_index is None
    assert result.end_index is None
    assert result.quote == quote


def test_empty_and_whitespace_only_quotes_are_unverified() -> None:
    raw = "Build an inventory dashboard for our warehouse team."

    for bad_quote in ("", "   ", "\n\t"):
        result = verify_evidence_quote(raw, bad_quote)
        assert result.verified is False
        assert result.match_type == "unverified"
        assert result.matched_text is None
        assert result.start_index is None
        assert result.end_index is None


def test_empty_raw_request_returns_unverified() -> None:
    result = verify_evidence_quote("", "some quote")
    assert result.verified is False
    assert result.match_type == "unverified"
    assert result.start_index is None
    assert result.end_index is None


def test_special_regex_characters_match_literally() -> None:
    raw = "Budget must be under $5,000 (USD) for v1.0 [beta+launch]."
    quote = "$5,000 (USD) for v1.0 [beta+launch]"

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "exact"
    assert raw[result.start_index : result.end_index] == quote


def test_leading_whitespace_in_raw_request_preserves_true_offsets() -> None:
    raw = "   Build a landing page with signup form."
    quote = "landing page with signup form"

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.start_index == 11
    assert raw[result.start_index : result.end_index] == quote


def test_verify_brief_quotes_computes_accurate_summary_and_preserves_fields() -> None:
    raw = (
        "We need a mobile-friendly web portal for clinic bookings. "
        "It should look modern and feel fast."
    )
    extracted = RawExtractedBrief(
        title="Clinic Booking Portal",
        summary="A mobile-friendly web portal for clinic bookings.",
        confirmed_requirements=[
            RawConfirmedRequirement(
                id="REQ-1",
                title="Mobile-friendly booking portal",
                description="Support clinic bookings via a responsive web portal.",
                category="functional",
                evidence_quote="mobile-friendly web portal for clinic bookings",
            ),
            RawConfirmedRequirement(
                id="REQ-2",
                title="Unverified extra requirement",
                description="Should not be marked verified when quote is fabricated.",
                category="technical",
                evidence_quote="must use Kubernetes microservices",
            ),
        ],
        unclear_requirements=[
            RawUnclearRequirement(
                id="UNC-1",
                topic="Visual style and performance",
                reason="Subjective terms 'modern' and 'fast' are not quantified.",
                evidence_quote="look modern and feel fast",
            )
        ],
        missing_requirements=[
            MissingRequirement(
                id="MIS-1",
                area="Timeline",
                description="No target launch date is provided.",
                impact="Affects phasing and resource planning.",
                priority="high",
            )
        ],
        deliverables=[
            RawDeliverable(
                id="DEL-1",
                title="Responsive booking web app",
                description="Web application for patient appointment scheduling.",
                linked_requirement_ids=["REQ-1"],
            )
        ],
        clarification_questions=[
            RawClarificationQuestion(
                id="Q-1",
                question="What is your target launch date?",
                priority="high",
                related_gap_id="MIS-1",
                why_it_matters="Determines MVP scope and sprint schedule.",
            )
        ],
    )

    brief, summary = verify_brief_quotes(raw, extracted)

    assert summary.total_quotes == 3
    assert summary.verified_quotes == 2
    assert summary.unverified_quotes == 1
    assert summary.demoted_to_unclear == 1

    # Only verified requirements may remain in confirmed_requirements
    assert len(brief.confirmed_requirements) == 1
    assert brief.confirmed_requirements[0].id == "REQ-1"
    assert brief.confirmed_requirements[0].evidence.verified is True

    # Unverified REQ-2 is demoted to unclear_requirements with null offsets
    demoted = [item for item in brief.unclear_requirements if item.id == "REQ-2"]
    assert len(demoted) == 1
    assert demoted[0].evidence.verified is False
    assert demoted[0].evidence.start_index is None
    assert demoted[0].evidence.end_index is None
    assert "Demoted from confirmed" in demoted[0].reason

    orig_unclear = [item for item in brief.unclear_requirements if item.id == "UNC-1"]
    assert len(orig_unclear) == 1
    assert orig_unclear[0].evidence.verified is True

    assert brief.deliverables[0].status == "pending"
    assert brief.deliverables[0].is_custom is False
    assert brief.clarification_questions[0].answer == ""
    assert len(brief.missing_requirements) == 1


def test_crlf_multiline_request_matches_lf_and_single_line_quotes() -> None:
    raw = "Line one.\r\n\r\nWe need   automated\r\nweekly invoices for clients.\r\nThanks!"
    quote = "automated\nweekly invoices for clients."

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "whitespace_normalized"
    assert result.start_index is not None
    assert result.end_index is not None
    assert raw[result.start_index : result.end_index] == result.matched_text
    assert "\r\n" in result.matched_text


def test_unicode_em_dash_exact_offsets() -> None:
    raw = "Design-wise, it should look clean, warm, and modern — something memorable."
    quote = "clean, warm, and modern — something memorable."

    result = verify_evidence_quote(raw, quote)

    assert result.verified is True
    assert result.match_type == "exact"
    assert raw[result.start_index : result.end_index] == quote
