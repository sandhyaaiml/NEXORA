
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileSearch,
  GitBranch,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { SessionBriefRecord } from "../types/brief";
import type { HealthResponse } from "../types/health";
import {
  buildDependencyCoverage,
  formatShortTimestamp,
} from "../utils/analysis";

interface HomePageProps {
  health: HealthResponse | null;
  healthStatus: "loading" | "online" | "offline";
  sessionBriefs: SessionBriefRecord[];
  onStartNewBrief: () => void;
  onOpenBrief: (sessionId: string) => void;
  onDeleteBrief: (sessionId: string) => void;
}

export function HomePage({
  health,
  healthStatus,
  sessionBriefs,
  onStartNewBrief,
  onOpenBrief,
  onDeleteBrief,
}: HomePageProps) {
  return (
    <div className="space-y-8">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-2xl border border-violet-500/20 bg-[#11111c] p-6 shadow-[0_0_40px_rgba(124,58,237,0.08)] sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              NEXORA — BriefReady
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Turn messy client requests into{" "}
              <span className="bg-gradient-to-r from-violet-400 to-cyan-300 bg-clip-text text-transparent">
                verified, editable briefs
              </span>
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
              Paste any unstructured email, call summary, or chat message. BriefReady
              uses Gemini structured extraction and deterministic quote verification to
              separate confirmed scope from ambiguity, surface missing decisions, draft
              deliverables, and prepare client clarification questions.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartNewBrief}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:from-violet-500 hover:to-indigo-500 focus:ring-2 focus:ring-violet-400 focus:ring-offset-2 focus:ring-offset-[#11111c] focus:outline-none"
              >
                <Plus className="h-4 w-4" />
                Start New Brief
                <ArrowRight className="h-4 w-4" />
              </button>

              {sessionBriefs.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenBrief(sessionBriefs[0].session_id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-300 transition hover:border-cyan-400/30 hover:bg-cyan-400/10 hover:text-cyan-300"
                >
                  Open Latest Brief
                </button>
              )}
            </div>
          </div>

          {/* Live status panel */}
          <div className="rounded-xl border border-white/10 bg-[#09090f]/70 p-5 backdrop-blur-sm lg:col-span-4">
            <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              System Readiness
            </h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">FastAPI Backend</dt>
                <dd
                  className={`font-semibold ${
                    healthStatus === "online"
                      ? "text-emerald-400"
                      : healthStatus === "offline"
                        ? "text-rose-400"
                        : "text-slate-500"
                  }`}
                >
                  {healthStatus === "online"
                    ? "Connected"
                    : healthStatus === "offline"
                      ? "Offline"
                      : "Checking…"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Gemini Extraction</dt>
                <dd
                  className={`font-semibold ${
                    health?.config.gemini_configured
                      ? "text-emerald-400"
                      : "text-amber-400"
                  }`}
                >
                  {health?.config.gemini_configured ? "Ready" : "Not configured"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Active Model</dt>
                <dd className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[11px] text-cyan-300">
                  {health?.config.gemini_model || "—"}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Database Persistence</dt>
                <dd className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Database className="h-3.5 w-3.5" />
                  Next phase
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Three core intelligence upgrades */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Built for Grounded Project Scoping
            </h2>
            <p className="text-sm text-slate-400">
              Every brief runs through deterministic validation after real Gemini extraction.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-[#11111c] p-5 shadow-lg transition hover:border-emerald-400/30 hover:shadow-emerald-950/20">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-100">
              Evidence-Linked Requirement Validation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Every confirmed and unclear item maps to a verbatim quote and exact character
              span in the original request. Unverified claims are deterministically demoted
              out of confirmed scope.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#11111c] p-5 shadow-lg transition hover:border-amber-400/30 hover:shadow-amber-950/20">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-amber-400">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-100">
              Intelligent Missing-Decision Prioritisation
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Ranks missing and ambiguous decisions using priority, unverified status, and
              deliverable impact so teams resolve the highest-risk scope blockers first.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#11111c] p-5 shadow-lg transition hover:border-violet-400/30 hover:shadow-violet-950/20">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-violet-400/20 bg-violet-400/10 text-violet-400">
              <GitBranch className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-100">
              Dependency-Aware Clarification & Scope Comparison
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Traces requirements → deliverables and gaps → questions, highlights uncovered
              risks, and diffs your edited brief against the immutable original AI snapshot.
            </p>
          </div>
        </div>
      </section>

      {/* Current session briefs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Session Briefs
            </h2>
            <p className="text-xs text-slate-500">
              Briefs generated in this browser session. Supabase database persistence is not
              connected yet — refresh will clear session state.
            </p>
          </div>

          {sessionBriefs.length > 0 && (
            <button
              type="button"
              onClick={onStartNewBrief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-300 transition hover:bg-violet-500/20"
            >
              <Plus className="h-3.5 w-3.5" />
              New Brief
            </button>
          )}
        </div>

        {sessionBriefs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#11111c] px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-400/20 bg-violet-500/10 text-violet-400">
              <FileSearch className="h-6 w-6" />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-slate-100">
              No briefs generated yet
            </h3>

            <p className="mt-1 max-w-md text-xs text-slate-400">
              Paste an unstructured client request to call the live FastAPI + Gemini
              extraction pipeline and review your verified project brief.
            </p>

            <button
              type="button"
              onClick={onStartNewBrief}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-violet-500 hover:to-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Start New Brief
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sessionBriefs.map((record) => {
              const coverage = buildDependencyCoverage(record.current_brief);
              const { verified_quotes, total_quotes } = record.verification_summary;

              return (
                <div
                  key={record.session_id}
                  className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#11111c] p-5 shadow-lg transition hover:border-violet-400/30 hover:shadow-violet-950/20"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">
                          {record.current_brief.title}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Generated {formatShortTimestamp(record.generated_at)} ·{" "}
                          <span className="font-mono">{record.model_used}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteBrief(record.session_id)}
                        aria-label={`Remove ${record.current_brief.title} from session`}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {record.current_brief.summary}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 font-medium text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        {verified_quotes}/{total_quotes} quotes
                      </span>

                      <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-2 py-0.5 font-medium text-cyan-300">
                        Readiness {coverage.readinessScore}%
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenBrief(record.session_id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-400 transition hover:text-cyan-300"
                    >
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
