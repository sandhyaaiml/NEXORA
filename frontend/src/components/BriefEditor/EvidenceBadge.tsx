import { LocateFixed, ShieldAlert, ShieldCheck, UserCheck } from "lucide-react";
import type { EvidenceQuote } from "../../types/brief";

interface EvidenceBadgeProps {
  id: string;
  label: string;
  section: "confirmed" | "unclear";
  evidence: EvidenceQuote;
  manuallyAdded?: boolean;
  isActive?: boolean;
  onInspect?: () => void;
}

const MATCH_LABELS: Record<EvidenceQuote["match_type"], string> = {
  exact: "Exact match",
  case_insensitive: "Case-insensitive",
  whitespace_normalized: "Whitespace-normalized",
  unverified: "Unverified",
};

export function EvidenceBadge({
  evidence,
  manuallyAdded,
  isActive,
  onInspect,
}: EvidenceBadgeProps) {
  if (manuallyAdded) {
    return (
      <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-900">
        <div className="flex items-center gap-1.5 font-medium">
          <UserCheck className="h-3.5 w-3.5 text-sky-600" />
          Manually confirmed by reviewer (not AI quote-verified)
        </div>
        {evidence.quote && (
          <p className="mt-1 italic text-sky-800">“{evidence.quote}”</p>
        )}
      </div>
    );
  }

  const canJump =
    evidence.verified &&
    evidence.start_index !== null &&
    evidence.end_index !== null &&
    Boolean(onInspect);

  return (
    <div
      className={`mt-3 rounded-lg border px-3 py-2 text-xs transition ${
        evidence.verified
          ? isActive
            ? "border-indigo-300 bg-indigo-50/70 text-indigo-950"
            : "border-emerald-200/80 bg-emerald-50/50 text-slate-800"
          : "border-rose-200 bg-rose-50/80 text-rose-900"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 font-semibold ${
              evidence.verified ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {evidence.verified ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : (
              <ShieldAlert className="h-3.5 w-3.5" />
            )}
            {MATCH_LABELS[evidence.match_type]}
          </span>
          {evidence.verified &&
            evidence.start_index !== null &&
            evidence.end_index !== null && (
              <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-600 ring-1 ring-slate-200/80">
                [{evidence.start_index}:{evidence.end_index}]
              </span>
            )}
        </div>

        {canJump && (
          <button
            type="button"
            onClick={onInspect}
            className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
          >
            <LocateFixed className="h-3 w-3" />
            Show in source
          </button>
        )}
      </div>

      <blockquote className="mt-1.5 border-l-2 border-current/25 pl-2.5 leading-relaxed italic text-slate-700">
        {evidence.quote ? `“${evidence.quote}”` : "No quote returned by model."}
      </blockquote>

      {!evidence.verified && (
        <p className="mt-1.5 text-[11px] font-medium text-rose-700">
          Warning: Could not match this quote verbatim inside the original client request.
          Verify directly with the client before locking scope.
        </p>
      )}
    </div>
  );
}
