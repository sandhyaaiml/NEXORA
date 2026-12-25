import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Layers,
  Link2Off,
  MessageSquarePlus,
  ShieldAlert,
} from "lucide-react";
import type { ProjectBriefData } from "../../types/brief";
import {
  buildDependencyCoverage,
  buildPrioritizedDecisions,
  getMissingAreaBadgeClass,
} from "../../utils/analysis";

interface PriorityAndDependencyPanelProps {
  brief: ProjectBriefData;
  onAddQuestionForGap: (gapId: string, label: string) => void;
  onJumpToItem: (id: string) => void;
}

export function PriorityAndDependencyPanel({
  brief,
  onAddQuestionForGap,
  onJumpToItem,
}: PriorityAndDependencyPanelProps) {
  const decisions = buildPrioritizedDecisions(brief);
  const coverage = buildDependencyCoverage(brief);

  const highRiskCount = decisions.filter(
    (d) => !d.answered && (d.priority === "high" || d.kind === "demoted"),
  ).length;

  return (
    <div className="space-y-6">
      {/* Top KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">Scope Readiness Score</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {coverage.readinessScore}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full ${
                coverage.readinessScore >= 80
                  ? "bg-emerald-500"
                  : coverage.readinessScore >= 55
                    ? "bg-amber-500"
                    : "bg-rose-500"
              }`}
              style={{ width: `${coverage.readinessScore}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">High-Risk Blockers</p>
          <p
            className={`mt-1 text-2xl font-bold tracking-tight ${
              highRiskCount > 0 ? "text-rose-600" : "text-emerald-600"
            }`}
          >
            {highRiskCount}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Unresolved high-priority / demoted gaps
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">Gap Question Coverage</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {coverage.coveredGaps}/{coverage.totalGaps}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {coverage.uncoveredGaps.length === 0
              ? "Every gap has a linked question"
              : `${coverage.uncoveredGaps.length} gap(s) lack a question`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">Traceability Alerts</p>
          <p
            className={`mt-1 text-2xl font-bold tracking-tight ${
              coverage.unlinkedDeliverables.length +
                coverage.requirementsWithoutDeliverables.length >
              0
                ? "text-amber-600"
                : "text-emerald-600"
            }`}
          >
            {coverage.unlinkedDeliverables.length +
              coverage.requirementsWithoutDeliverables.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Unlinked deliverables or uncovered reqs
          </p>
        </div>
      </div>

      {/* Improvement 2: Intelligent Missing-Decision Prioritisation */}
      <section className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Intelligent Missing-Decision Prioritisation
              </h2>
              <p className="text-xs text-slate-500">
                Scored deterministically using stated priority, unverified status, deliverable
                dependencies, and whether a clarification answer exists.
              </p>
            </div>
          </div>
        </div>

        {decisions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            No missing or unclear decisions remain.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">Rank / Score</th>
                  <th className="py-2.5 pr-3">Gap</th>
                  <th className="py-2.5 pr-3">Type</th>
                  <th className="py-2.5 pr-3">Dependencies</th>
                  <th className="py-2.5 text-right">Status / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {decisions.map((item, idx) => (
                  <tr key={item.id} className={item.answered ? "bg-emerald-50/25" : ""}>
                    <td className="py-3 pr-3 align-top">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-slate-400">#{idx + 1}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">
                          {item.score}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-3 align-top">
                      <button
                        type="button"
                        onClick={() => onJumpToItem(item.id)}
                        className="text-left font-semibold text-slate-900 hover:text-indigo-700"
                      >
                        <span className="mr-1.5 font-mono text-[11px] text-slate-500">
                          {item.id}
                        </span>
                        {item.title}
                      </button>
                      <p className="mt-0.5 max-w-md text-[11px] text-slate-500">
                        {item.impact}
                      </p>
                    </td>
                    <td className="py-3 pr-3 align-top">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          item.kind === "demoted"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : getMissingAreaBadgeClass(item.priority)
                        }`}
                      >
                        {item.kind === "demoted" && <ShieldAlert className="h-3 w-3" />}
                        {item.kind === "demoted" ? "Demoted" : item.kind} · {item.priority}
                      </span>
                    </td>
                    <td className="py-3 pr-3 align-top">
                      <div className="flex flex-wrap gap-1">
                        {item.linkedQuestions.map((q) => (
                          <span
                            key={q.id}
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              q.answer.trim()
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-violet-100 text-violet-700"
                            }`}
                          >
                            {q.id}
                          </span>
                        ))}
                        {item.linkedDeliverables.map((d) => (
                          <span
                            key={d.id}
                            className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700"
                          >
                            {d.id}
                          </span>
                        ))}
                        {item.linkedQuestions.length === 0 &&
                          item.linkedDeliverables.length === 0 && (
                            <span className="text-[11px] text-slate-400">None linked</span>
                          )}
                      </div>
                    </td>
                    <td className="py-3 text-right align-top">
                      {item.answered ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Answered
                        </span>
                      ) : item.coveredByQuestion ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700">
                          Awaiting reply
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAddQuestionForGap(item.id, item.title)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-50"
                        >
                          <MessageSquarePlus className="h-3 w-3" />
                          Add Question
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Improvement 3: Dependency-Aware Clarification Matrix */}
      <section className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <GitBranch className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Dependency-Aware Traceability Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Verifies how confirmed requirements flow into deliverables and flags any broken or
              missing links.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Requirement -> Deliverable mapping */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
            <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
              Confirmed Requirements → Deliverables
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {brief.confirmed_requirements.map((req) => {
                const linkedDels = brief.deliverables.filter((d) =>
                  d.linked_requirement_ids.includes(req.id),
                );
                return (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-white px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => onJumpToItem(req.id)}
                      className="min-w-0 truncate text-left font-medium text-slate-800 hover:text-indigo-700"
                    >
                      <span className="mr-1.5 font-mono text-[10px] font-semibold text-emerald-700">
                        {req.id}
                      </span>
                      {req.title}
                    </button>
                    <div className="flex flex-wrap items-center gap-1">
                      {linkedDels.length > 0 ? (
                        linkedDels.map((d) => (
                          <span
                            key={d.id}
                            className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200"
                          >
                            {d.id}
                          </span>
                        ))
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                          <AlertTriangle className="h-3 w-3" />
                          No deliverable
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Alerts / Gaps */}
          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
            <h3 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
              Dependency Integrity Checks
            </h3>

            {coverage.uncoveredGaps.length === 0 &&
            coverage.unlinkedDeliverables.length === 0 &&
            coverage.brokenDeliverableRefs.length === 0 &&
            coverage.requirementsWithoutDeliverables.length === 0 ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Every gap is covered by a clarification question, and every confirmed
                  requirement maps to a deliverable.
                </span>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {coverage.uncoveredGaps.map((gap) => (
                  <div
                    key={gap.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-amber-950"
                  >
                    <span>
                      <strong className="font-mono">{gap.id}</strong> ({gap.title}) has no
                      linked clarification question.
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddQuestionForGap(gap.id, gap.title)}
                      className="shrink-0 font-semibold text-indigo-700 hover:underline"
                    >
                      Fix
                    </button>
                  </div>
                ))}

                {coverage.unlinkedDeliverables.map((del) => (
                  <div
                    key={del.id}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700"
                  >
                    <Link2Off className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <span>
                      Deliverable <strong className="font-mono">{del.id}</strong> (
                      {del.title}) is not linked to any requirement.
                    </span>
                  </div>
                ))}

                {coverage.brokenDeliverableRefs.map((ref, idx) => (
                  <div
                    key={`${ref.deliverableId}-${ref.missingRefId}-${idx}`}
                    className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800"
                  >
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                    <span>
                      Deliverable <strong className="font-mono">{ref.deliverableId}</strong>{" "}
                      references deleted/unknown ID{" "}
                      <strong className="font-mono">{ref.missingRefId}</strong>.
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
