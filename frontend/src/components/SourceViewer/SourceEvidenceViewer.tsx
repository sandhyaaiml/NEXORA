import { useEffect, useMemo, useRef } from "react";
import { Quote, ShieldAlert, ShieldCheck } from "lucide-react";
import type {
  ActiveHighlight,
  ConfirmedRequirement,
  UnclearRequirement,
  VerificationSummary,
} from "../../types/brief";

interface SourceEvidenceViewerProps {
  rawRequest: string;
  confirmedRequirements: ConfirmedRequirement[];
  unclearRequirements: UnclearRequirement[];
  verificationSummary: VerificationSummary;
  activeHighlight: ActiveHighlight | null;
  onSelectHighlight: (highlight: ActiveHighlight) => void;
}

interface SpanItem {
  id: string;
  label: string;
  section: "confirmed" | "unclear";
  start: number;
  end: number;
}

interface TextSegment {
  text: string;
  span: SpanItem | null;
  isActive: boolean;
}

export function SourceEvidenceViewer({
  rawRequest,
  confirmedRequirements,
  unclearRequirements,
  verificationSummary,
  activeHighlight,
  onSelectHighlight,
}: SourceEvidenceViewerProps) {
  const activeMarkRef = useRef<HTMLElement | null>(null);

  const spans = useMemo<SpanItem[]>(() => {
    const collected: SpanItem[] = [];
    for (const req of confirmedRequirements) {
      if (
        !req.manually_added &&
        req.evidence.verified &&
        req.evidence.start_index !== null &&
        req.evidence.end_index !== null &&
        req.evidence.end_index > req.evidence.start_index &&
        req.evidence.end_index <= rawRequest.length
      ) {
        collected.push({
          id: req.id,
          label: req.title,
          section: "confirmed",
          start: req.evidence.start_index,
          end: req.evidence.end_index,
        });
      }
    }
    for (const unc of unclearRequirements) {
      if (
        !unc.manually_added &&
        unc.evidence.verified &&
        unc.evidence.start_index !== null &&
        unc.evidence.end_index !== null &&
        unc.evidence.end_index > unc.evidence.start_index &&
        unc.evidence.end_index <= rawRequest.length
      ) {
        collected.push({
          id: unc.id,
          label: unc.topic,
          section: "unclear",
          start: unc.evidence.start_index,
          end: unc.evidence.end_index,
        });
      }
    }
    return collected;
  }, [confirmedRequirements, unclearRequirements, rawRequest.length]);

  const segments = useMemo<TextSegment[]>(() => {
    if (spans.length === 0) {
      return [{ text: rawRequest, span: null, isActive: false }];
    }

    // Active highlight always takes visual precedence if spans overlap.
    const sorted = [...spans].sort((a, b) => {
      const aActive = activeHighlight?.id === a.id ? 0 : 1;
      const bActive = activeHighlight?.id === b.id ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;
      if (a.start !== b.start) return a.start - b.start;
      return b.end - b.start - (a.end - a.start);
    });

    const chosen: SpanItem[] = [];
    for (const candidate of sorted) {
      const overlaps = chosen.some(
        (existing) => candidate.start < existing.end && candidate.end > existing.start,
      );
      if (!overlaps) {
        chosen.push(candidate);
      }
    }
    chosen.sort((a, b) => a.start - b.start);

    const out: TextSegment[] = [];
    let cursor = 0;
    for (const span of chosen) {
      if (span.start > cursor) {
        out.push({
          text: rawRequest.slice(cursor, span.start),
          span: null,
          isActive: false,
        });
      }
      out.push({
        text: rawRequest.slice(span.start, span.end),
        span,
        isActive: activeHighlight?.id === span.id,
      });
      cursor = span.end;
    }
    if (cursor < rawRequest.length) {
      out.push({
        text: rawRequest.slice(cursor),
        span: null,
        isActive: false,
      });
    }
    return out;
  }, [rawRequest, spans, activeHighlight]);

  useEffect(() => {
    if (activeHighlight && activeMarkRef.current) {
      activeMarkRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeHighlight]);

  const groundPercent =
    verificationSummary.total_quotes === 0
      ? 100
      : Math.round(
          (verificationSummary.verified_quotes / verificationSummary.total_quotes) *
            100,
        );

  return (
    <aside className="flex flex-col rounded-2xl border border-slate-200/90 bg-white shadow-xs lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]">
      {/* Header */}
      <div className="space-y-3 border-b border-slate-100 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Quote className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Original Client Request
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
              verificationSummary.unverified_quotes === 0
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {verificationSummary.unverified_quotes === 0 ? (
              <ShieldCheck className="h-3 w-3" />
            ) : (
              <ShieldAlert className="h-3 w-3" />
            )}
            {verificationSummary.verified_quotes}/{verificationSummary.total_quotes} verified
          </span>
        </div>

        {/* Grounding bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Evidence Grounding Score</span>
            <span className="font-semibold text-slate-700">{groundPercent}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                verificationSummary.unverified_quotes === 0
                  ? "bg-emerald-500"
                  : "bg-amber-500"
              }`}
              style={{ width: `${groundPercent}%` }}
            />
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-emerald-300 bg-emerald-100" />
            Confirmed quote
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-amber-300 bg-amber-100" />
            Unclear quote
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs border border-indigo-400 bg-indigo-100" />
            Active selection
          </span>
        </div>
      </div>

      {/* Scrollable source text */}
      <div className="overflow-y-auto p-4">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 font-sans text-sm leading-7 whitespace-pre-wrap text-slate-800">
          {segments.map((seg, idx) => {
            if (!seg.span) {
              return <span key={`txt-${idx}`}>{seg.text}</span>;
            }
            const span = seg.span;
            const colorClass = seg.isActive
              ? "bg-indigo-200/90 text-indigo-950 ring-2 ring-indigo-500 quote-active-pulse"
              : span.section === "confirmed"
                ? "bg-emerald-100/80 text-emerald-950 border-b-2 border-emerald-400 hover:bg-emerald-200/80"
                : "bg-amber-100/85 text-amber-950 border-b-2 border-amber-400 hover:bg-amber-200/85";

            return (
              <mark
                key={`${span.id}-${idx}`}
                ref={seg.isActive ? activeMarkRef : undefined}
                onClick={() =>
                  onSelectHighlight({
                    id: span.id,
                    label: span.label,
                    section: span.section,
                    start_index: span.start,
                    end_index: span.end,
                    verified: true,
                  })
                }
                title={`${span.id}: ${span.label} (chars ${span.start}–${span.end})`}
                className={`cursor-pointer rounded px-0.5 transition ${colorClass}`}
              >
                {seg.text}
              </mark>
            );
          })}
        </div>

        {/* Active highlight metadata footer */}
        {activeHighlight && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/80 p-3 text-xs text-indigo-900">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-semibold">{activeHighlight.id}</span>
              <span className="font-mono text-[11px] text-indigo-700">
                chars [{activeHighlight.start_index}:{activeHighlight.end_index}]
              </span>
            </div>
            <p className="mt-1 truncate text-indigo-800">{activeHighlight.label}</p>
          </div>
        )}

        {verificationSummary.demoted_to_unclear > 0 && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <span>
              <strong>{verificationSummary.demoted_to_unclear}</strong> AI-proposed
              confirmed requirement(s) were automatically demoted to Unclear because
              their quote could not be verified verbatim.
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
