import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Edit3,
  Eye,
  FileSearch,
  GitBranch,
  GitCompareArrows,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import type {
  ActiveHighlight,
  ProjectBriefData,
  SessionBriefRecord,
  UnclearRequirement,
} from "../types/brief";
import {
  buildDependencyCoverage,
  compareBriefVersions,
  computeLiveVerificationSummary,
  generateNextId,
} from "../utils/analysis";
import { ConfirmedSection } from "../components/BriefEditor/ConfirmedSection";
import { DeliverablesSection } from "../components/BriefEditor/DeliverablesSection";
import { MissingSection } from "../components/BriefEditor/MissingSection";
import { QuestionsSection } from "../components/BriefEditor/QuestionsSection";
import { UnclearSection } from "../components/BriefEditor/UnclearSection";
import { PriorityAndDependencyPanel } from "../components/Insights/PriorityAndDependencyPanel";
import { ScopeComparisonPanel } from "../components/Insights/ScopeComparisonPanel";
import { BriefPreview } from "../components/Preview/BriefPreview";
import { SourceEvidenceViewer } from "../components/SourceViewer/SourceEvidenceViewer";

type WorkspaceTab = "analysis" | "insights" | "compare" | "preview";

interface WorkspacePageProps {
  record: SessionBriefRecord;
  onUpdateBrief: (nextBrief: ProjectBriefData) => void;
  onResetToOriginal: () => void;
  onBackToDashboard: () => void;
  onStartNewBrief: () => void;
  onNotify: (message: string) => void;
}

export function WorkspacePage({
  record,
  onUpdateBrief,
  onResetToOriginal,
  onBackToDashboard,
  onStartNewBrief,
  onNotify,
}: WorkspacePageProps) {
  const [tab, setTab] = useState<WorkspaceTab>("analysis");
  const [activeHighlight, setActiveHighlight] = useState<ActiveHighlight | null>(null);
  const [mobileShowSource, setMobileShowSource] = useState(false);

  const [editingHeader, setEditingHeader] = useState(false);
  const [headerDraft, setHeaderDraft] = useState({
    title: record.current_brief.title,
    summary: record.current_brief.summary,
  });

  const brief = record.current_brief;

  const liveVerification = useMemo(
    () => computeLiveVerificationSummary(brief, record.verification_summary),
    [brief, record.verification_summary],
  );

  const coverage = useMemo(() => buildDependencyCoverage(brief), [brief]);
  const diff = useMemo(
    () => compareBriefVersions(record.original_brief, brief),
    [record.original_brief, brief],
  );

  const coveredGapIds = useMemo(() => {
    const s = new Set<string>();
    for (const q of brief.clarification_questions) {
      if (q.related_gap_id) s.add(q.related_gap_id);
    }
    return s;
  }, [brief.clarification_questions]);

  const answeredGapIds = useMemo(() => {
    const s = new Set<string>();
    for (const q of brief.clarification_questions) {
      if (q.related_gap_id && q.answer.trim().length > 0) s.add(q.related_gap_id);
    }
    return s;
  }, [brief.clarification_questions]);

  const availableRequirementIds = useMemo(
    () => [
      ...brief.confirmed_requirements.map((r) => r.id),
      ...brief.unclear_requirements.map((u) => u.id),
    ],
    [brief.confirmed_requirements, brief.unclear_requirements],
  );

  function saveHeader() {
    if (!headerDraft.title.trim()) return;
    onUpdateBrief({
      ...brief,
      title: headerDraft.title.trim(),
      summary: headerDraft.summary.trim(),
    });
    setEditingHeader(false);
    onNotify("Brief title and summary updated.");
  }

  function handlePromoteToConfirmed(item: UnclearRequirement) {
    const nextUnclear = brief.unclear_requirements.filter((u) => u.id !== item.id);
    const nextConfirmed = [
      ...brief.confirmed_requirements,
      {
        id: item.id,
        title: item.topic,
        description: item.reason,
        category: "functional" as const,
        evidence: item.evidence,
        manually_added: true,
      },
    ];
    onUpdateBrief({
      ...brief,
      confirmed_requirements: nextConfirmed,
      unclear_requirements: nextUnclear,
    });
    onNotify(`${item.id} manually promoted to Confirmed Requirements.`);
  }

  function handleAddQuestionForGap(gapId: string, label: string) {
    const nextId = generateNextId(
      "Q",
      brief.clarification_questions.map((q) => q.id),
    );
    const isHighMissing = brief.missing_requirements.some(
      (m) => m.id === gapId && m.priority === "high",
    );
    onUpdateBrief({
      ...brief,
      clarification_questions: [
        ...brief.clarification_questions,
        {
          id: nextId,
          question: `Could you clarify your expectations and requirements for "${label}"?`,
          priority: isHighMissing ? "high" : "medium",
          related_gap_id: gapId,
          why_it_matters: `Addresses open scope gap ${gapId} to reduce revision and estimation risk.`,
          answer: "",
        },
      ],
    });
    setTab("analysis");
    onNotify(`Added clarification question ${nextId} linked to ${gapId}.`);
    window.setTimeout(() => {
      document
        .getElementById("section-questions")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }

  function handleJumpToItem(id: string) {
    setTab("analysis");
    window.setTimeout(() => {
      const el = document.getElementById(`item-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("quote-active-pulse");
        window.setTimeout(() => el.classList.remove("quote-active-pulse"), 1200);
      }
    }, 80);
  }

  function handleInspectHighlight(highlight: ActiveHighlight) {
    setActiveHighlight(highlight);
    setMobileShowSource(true);
  }

  return (
    <div className="space-y-5">
      {/* Top workspace header */}
      <div className="no-print space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </button>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-600">
              {record.model_used}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                liveVerification.unverified_quotes === 0
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {liveVerification.unverified_quotes === 0 ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <ShieldAlert className="h-3.5 w-3.5" />
              )}
              {liveVerification.verified_quotes}/{liveVerification.total_quotes} verified
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
              Readiness {coverage.readinessScore}%
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {diff.hasChanges && (
              <button
                type="button"
                onClick={onResetToOriginal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Edits
              </button>
            )}
            <button
              type="button"
              onClick={onStartNewBrief}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              New Brief
            </button>
          </div>
        </div>

        {/* Editable title + summary */}
        {editingHeader ? (
          <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <input
              type="text"
              value={headerDraft.title}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, title: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-lg font-bold text-slate-900"
            />
            <textarea
              rows={3}
              value={headerDraft.summary}
              onChange={(e) =>
                setHeaderDraft({ ...headerDraft, summary: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingHeader(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                type="button"
                onClick={saveHeader}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Check className="h-3.5 w-3.5" />
                Save Overview
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {brief.title}
              </h1>
              <p className="mt-1.5 max-w-4xl text-sm leading-relaxed text-slate-600">
                {brief.summary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHeaderDraft({ title: brief.title, summary: brief.summary });
                setEditingHeader(true);
              }}
              title="Edit title and summary"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Edit Overview</span>
            </button>
          </div>
        )}

        {/* Mode tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          {(
            [
              { id: "analysis", label: "Brief Analysis", icon: FileSearch },
              {
                id: "insights",
                label: "Priority & Dependencies",
                icon: GitBranch,
                badge:
                  coverage.uncoveredGaps.length > 0
                    ? coverage.uncoveredGaps.length
                    : undefined,
              },
              {
                id: "compare",
                label: "Scope Comparison",
                icon: GitCompareArrows,
                badge: diff.counts.totalEdits > 0 ? diff.counts.totalEdits : undefined,
              },
              { id: "preview", label: "Brief Preview", icon: Eye },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
                {"badge" in item && item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      {tab === "analysis" && (
        <div className="space-y-4">
          {/* Mobile source viewer toggle */}
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setMobileShowSource((v) => !v)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-indigo-700 shadow-xs"
            >
              {mobileShowSource
                ? "Hide Original Client Request"
                : "Show Original Client Request & Evidence Highlights"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left source viewer */}
            <div
              className={`${mobileShowSource ? "block" : "hidden"} lg:col-span-5 lg:block`}
            >
              <SourceEvidenceViewer
                rawRequest={record.raw_request}
                confirmedRequirements={brief.confirmed_requirements}
                unclearRequirements={brief.unclear_requirements}
                verificationSummary={liveVerification}
                activeHighlight={activeHighlight}
                onSelectHighlight={(hl) => {
                  setActiveHighlight(hl);
                  handleJumpToItem(hl.id);
                }}
              />
            </div>

            {/* Right 5 editable sections */}
            <div className="space-y-5 lg:col-span-7">
              <ConfirmedSection
                items={brief.confirmed_requirements}
                activeHighlightId={activeHighlight?.id ?? null}
                onInspectHighlight={handleInspectHighlight}
                onChange={(next) =>
                  onUpdateBrief({ ...brief, confirmed_requirements: next })
                }
              />

              <UnclearSection
                items={brief.unclear_requirements}
                activeHighlightId={activeHighlight?.id ?? null}
                coveredGapIds={coveredGapIds}
                onInspectHighlight={handleInspectHighlight}
                onChange={(next) =>
                  onUpdateBrief({ ...brief, unclear_requirements: next })
                }
                onPromoteToConfirmed={handlePromoteToConfirmed}
                onAddQuestionForGap={handleAddQuestionForGap}
              />

              <MissingSection
                items={brief.missing_requirements}
                coveredGapIds={coveredGapIds}
                answeredGapIds={answeredGapIds}
                onChange={(next) =>
                  onUpdateBrief({ ...brief, missing_requirements: next })
                }
                onAddQuestionForGap={handleAddQuestionForGap}
              />

              <DeliverablesSection
                items={brief.deliverables}
                availableRequirementIds={availableRequirementIds}
                onChange={(next) => onUpdateBrief({ ...brief, deliverables: next })}
                onJumpToRequirement={handleJumpToItem}
              />

              <QuestionsSection
                brief={brief}
                onChange={(next) =>
                  onUpdateBrief({ ...brief, clarification_questions: next })
                }
                onJumpToItem={handleJumpToItem}
                onNotify={onNotify}
              />
            </div>
          </div>
        </div>
      )}

      {tab === "insights" && (
        <PriorityAndDependencyPanel
          brief={brief}
          onAddQuestionForGap={handleAddQuestionForGap}
          onJumpToItem={handleJumpToItem}
        />
      )}

      {tab === "compare" && (
        <ScopeComparisonPanel
          originalBrief={record.original_brief}
          currentBrief={brief}
          onResetToOriginal={onResetToOriginal}
        />
      )}

      {tab === "preview" && (
        <BriefPreview
          brief={brief}
          verificationSummary={liveVerification}
          modelUsed={record.model_used}
          generatedAt={record.generated_at}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
