import {
  CheckSquare,
  Copy,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
} from "lucide-react";
import type { ProjectBriefData, VerificationSummary } from "../../types/brief";
import {
  exportBriefToMarkdown,
  formatShortTimestamp,
  getMissingAreaBadgeClass,
  sortByPriority,
} from "../../utils/analysis";

interface BriefPreviewProps {
  brief: ProjectBriefData;
  verificationSummary: VerificationSummary;
  modelUsed: string;
  generatedAt: string;
  onNotify: (message: string) => void;
}

export function BriefPreview({
  brief,
  verificationSummary,
  modelUsed,
  generatedAt,
  onNotify,
}: BriefPreviewProps) {
  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(
        exportBriefToMarkdown(brief, modelUsed, verificationSummary),
      );
      onNotify("Project brief copied as Markdown.");
    } catch {
      onNotify("Clipboard access denied — use Print / Save PDF instead.");
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <p className="text-xs text-slate-600">
          Client-ready preview reflecting all current edits. Server-side ReportLab PDF
          export will be added in a later phase.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyMarkdown()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* Document paper */}
      <article className="print-only-full mx-auto max-w-4xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        {/* Letterhead */}
        <header className="border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-indigo-600 uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                NEXORA – BriefReady
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {brief.title}
              </h1>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <p>
                <span className="font-semibold text-slate-800">Prepared:</span>{" "}
                {formatShortTimestamp(generatedAt)}
              </p>
              <p className="mt-1">
                <span className="font-semibold text-slate-800">Model:</span>{" "}
                <span className="font-mono">{modelUsed}</span>
              </p>
              <p className="mt-1 inline-flex items-center gap-1">
                {verificationSummary.unverified_quotes === 0 ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                )}
                <span>
                  {verificationSummary.verified_quotes}/{verificationSummary.total_quotes}{" "}
                  quotes verified
                </span>
              </p>
            </div>
          </div>
        </header>

        {/* Executive Summary */}
        <section className="print-break-inside-avoid space-y-2">
          <h2 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
            1. Executive Summary
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">{brief.summary}</p>
        </section>

        {/* Confirmed Requirements */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
            2. Confirmed Requirements ({brief.confirmed_requirements.length})
          </h2>
          {brief.confirmed_requirements.length === 0 ? (
            <p className="text-xs text-slate-500">None listed.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-[11px] font-semibold text-slate-500 uppercase">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Requirement</th>
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2">Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brief.confirmed_requirements.map((req) => (
                    <tr key={req.id} className="print-break-inside-avoid">
                      <td className="py-2.5 pr-3 align-top font-mono font-semibold text-slate-700">
                        {req.id}
                      </td>
                      <td className="py-2.5 pr-3 align-top">
                        <p className="font-semibold text-slate-900">{req.title}</p>
                        <p className="mt-0.5 text-slate-600">{req.description}</p>
                      </td>
                      <td className="py-2.5 pr-3 align-top text-slate-600 capitalize">
                        {req.category.replace("_", " ")}
                      </td>
                      <td className="py-2.5 align-top text-[11px] text-slate-600">
                        {req.manually_added ? (
                          <span className="font-medium text-sky-700">
                            Manually confirmed
                          </span>
                        ) : req.evidence.verified ? (
                          <div>
                            <span className="font-semibold text-emerald-700">
                              Verified
                            </span>{" "}
                            <span className="font-mono text-[10px] text-slate-400">
                              [{req.evidence.start_index}:{req.evidence.end_index}]
                            </span>
                            <p className="mt-0.5 italic">“{req.evidence.quote}”</p>
                          </div>
                        ) : (
                          <span className="font-semibold text-rose-700">Unverified</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Unclear Requirements */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
            3. Unclear Items Requiring Alignment ({brief.unclear_requirements.length})
          </h2>
          {brief.unclear_requirements.length === 0 ? (
            <p className="text-xs text-slate-500">None flagged.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {brief.unclear_requirements.map((unc) => (
                <li
                  key={unc.id}
                  className="rounded-lg border border-amber-200 bg-amber-50/50 p-3"
                >
                  <p className="font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono text-amber-700">{unc.id}</span>
                    {unc.topic}
                  </p>
                  <p className="mt-0.5 text-slate-700">{unc.reason}</p>
                  {unc.evidence.quote && (
                    <p className="mt-1 text-[11px] italic text-slate-600">
                      Quote ({unc.evidence.verified ? "verified" : "unverified"}): “
                      {unc.evidence.quote}”
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Missing Information */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
            4. Missing Information & Decisions ({brief.missing_requirements.length})
          </h2>
          {brief.missing_requirements.length === 0 ? (
            <p className="text-xs text-slate-500">None missing.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {sortByPriority(brief.missing_requirements).map((miss) => (
                <li
                  key={miss.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 p-3"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      <span className="mr-1.5 font-mono text-slate-500">{miss.id}</span>
                      {miss.area}
                    </p>
                    <p className="mt-0.5 text-slate-700">{miss.description}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Impact: {miss.impact}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${getMissingAreaBadgeClass(miss.priority)}`}
                  >
                    {miss.priority}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Deliverables */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
            5. Deliverables Checklist ({brief.deliverables.length})
          </h2>
          <ul className="space-y-2 text-xs">
            {brief.deliverables.map((del) => (
              <li
                key={del.id}
                className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3"
              >
                {del.status === "completed" ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono text-indigo-700">{del.id}</span>
                    {del.title}
                    <span className="ml-2 font-normal text-slate-400 capitalize">
                      ({del.status.replace("_", " ")})
                    </span>
                  </p>
                  <p className="mt-0.5 text-slate-600">{del.description}</p>
                  {del.linked_requirement_ids.length > 0 && (
                    <p className="mt-1 font-mono text-[10px] text-slate-500">
                      Traceability: {del.linked_requirement_ids.join(", ")}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Clarification Questions */}
        <section className="print-break-inside-avoid space-y-3">
          <h2 className="text-sm font-bold tracking-wider text-slate-900 uppercase">
            6. Client Clarification Questions ({brief.clarification_questions.length})
          </h2>
          <ol className="space-y-2.5 text-xs">
            {sortByPriority(brief.clarification_questions).map((q, idx) => (
              <li key={q.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    {idx + 1}. {q.question}
                  </p>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${getMissingAreaBadgeClass(q.priority)}`}
                  >
                    {q.priority}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Why it matters: {q.why_it_matters}
                </p>
                {q.answer.trim() && (
                  <p className="mt-2 rounded bg-emerald-50 px-2.5 py-1.5 text-emerald-900">
                    <span className="font-semibold">Answer / Note:</span> {q.answer}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>

        <footer className="border-t border-slate-200 pt-4 text-[11px] text-slate-400">
          Prepared with NEXORA – BriefReady. AI-extracted requirements were verified
          deterministically against the original client request.
        </footer>
      </article>
    </div>
  );
}
