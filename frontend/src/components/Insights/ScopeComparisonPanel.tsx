import {
  ArrowRight,
  GitCompareArrows,
  RotateCcw,
} from "lucide-react";
import type { ProjectBriefData } from "../../types/brief";
import { compareBriefVersions } from "../../utils/analysis";

interface ScopeComparisonPanelProps {
  originalBrief: ProjectBriefData;
  currentBrief: ProjectBriefData;
  onResetToOriginal: () => void;
}

const CHANGE_BADGE = {
  added: "border-emerald-200 bg-emerald-50 text-emerald-700",
  promoted: "border-sky-200 bg-sky-50 text-sky-700",
  modified: "border-amber-200 bg-amber-50 text-amber-800",
  removed: "border-rose-200 bg-rose-50 text-rose-700",
};

function formatDelta(n: number): string {
  if (n === 0) return "0";
  return n > 0 ? `+${n}` : String(n);
}

export function ScopeComparisonPanel({
  originalBrief,
  currentBrief,
  onResetToOriginal,
}: ScopeComparisonPanelProps) {
  const diff = compareBriefVersions(originalBrief, currentBrief);

  return (
    <div className="space-y-6">
      {/* Side-by-side summary strip */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <GitCompareArrows className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Scope Comparison: Original AI Snapshot vs. Edited Brief
              </h2>
              <p className="text-xs text-slate-500">
                Tracks every manual edit, promotion, status change, and recorded client answer.
              </p>
            </div>
          </div>

          {diff.hasChanges && (
            <button
              type="button"
              onClick={onResetToOriginal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Revert to AI Snapshot
            </button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Original AI Snapshot (Immutable)
            </p>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
              {originalBrief.title}
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <dt className="text-slate-500">Confirmed</dt>
                <dd className="font-semibold text-slate-900">
                  {originalBrief.confirmed_requirements.length}
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <dt className="text-slate-500">Unclear</dt>
                <dd className="font-semibold text-slate-900">
                  {originalBrief.unclear_requirements.length}
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <dt className="text-slate-500">Missing</dt>
                <dd className="font-semibold text-slate-900">
                  {originalBrief.missing_requirements.length}
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                <dt className="text-slate-500">Deliverables / Qs</dt>
                <dd className="font-semibold text-slate-900">
                  {originalBrief.deliverables.length} /{" "}
                  {originalBrief.clarification_questions.length}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold tracking-wide text-indigo-700 uppercase">
                Current Edited Brief
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
                <ArrowRight className="h-3 w-3" />
                {diff.counts.totalEdits} change(s)
              </span>
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-slate-900">
              {currentBrief.title}
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-indigo-200/60">
                <dt className="text-slate-500">Confirmed</dt>
                <dd className="font-semibold text-slate-900">
                  {currentBrief.confirmed_requirements.length}{" "}
                  <span className="text-[11px] font-medium text-indigo-600">
                    ({formatDelta(diff.counts.confirmedDelta)})
                  </span>
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-indigo-200/60">
                <dt className="text-slate-500">Unclear</dt>
                <dd className="font-semibold text-slate-900">
                  {currentBrief.unclear_requirements.length}{" "}
                  <span className="text-[11px] font-medium text-indigo-600">
                    ({formatDelta(diff.counts.unclearDelta)})
                  </span>
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-indigo-200/60">
                <dt className="text-slate-500">Missing</dt>
                <dd className="font-semibold text-slate-900">
                  {currentBrief.missing_requirements.length}{" "}
                  <span className="text-[11px] font-medium text-indigo-600">
                    ({formatDelta(diff.counts.missingDelta)})
                  </span>
                </dd>
              </div>
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-indigo-200/60">
                <dt className="text-slate-500">Answered Qs / Done Del.</dt>
                <dd className="font-semibold text-slate-900">
                  {diff.counts.answeredQuestions} / {diff.counts.completedDeliverables}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Detailed change log */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-semibold text-slate-900">Change Log</h3>
        {!diff.hasChanges ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
            No edits made yet. Modify any section in the Brief Analysis tab to see live
            scope differences here.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {diff.items.map((item, idx) => (
              <li
                key={`${item.section}-${item.id}-${idx}`}
                className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${CHANGE_BADGE[item.change]}`}
                    >
                      {item.change}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                      {item.section} · {item.id}
                    </span>
                    <span className="font-semibold text-slate-900">{item.label}</span>
                  </div>
                  <p className="text-slate-600">{item.details}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
