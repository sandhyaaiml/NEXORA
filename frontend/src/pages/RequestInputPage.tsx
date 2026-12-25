import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { ApiError, generateBrief } from "../api/client";
import type { GenerateBriefResponse } from "../types/brief";
import type { HealthResponse } from "../types/health";
import { SAMPLE_REQUEST_PRESETS } from "../utils/samples";

interface RequestInputPageProps {
  health: HealthResponse | null;
  healthStatus: "loading" | "online" | "offline";
  onBack: () => void;
  onGenerated: (response: GenerateBriefResponse, projectHint: string | null) => void;
}

const LOADING_STAGES = [
  "Sending client request to FastAPI backend…",
  "Extracting confirmed, unclear, and missing requirements with Gemini…",
  "Running deterministic quote & character-offset verification…",
  "Linking deliverables and prioritizing clarification questions…",
];

const MIN_NON_WHITESPACE_CHARS = 20;
const MAX_CHARS = 50000;

export function RequestInputPage({
  health,
  healthStatus,
  onBack,
  onGenerated,
}: RequestInputPageProps) {
  const [rawRequest, setRawRequest] = useState("");
  const [projectHint, setProjectHint] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState<{ title: string; message: string } | null>(null);

  useEffect(() => {
    if (!isLoading) {
      setLoadingStage(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStage((prev) =>
        prev < LOADING_STAGES.length - 1 ? prev + 1 : prev,
      );
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  const trimmedLength = rawRequest.trim().length;
  const isTooShort = trimmedLength > 0 && trimmedLength < MIN_NON_WHITESPACE_CHARS;
  const isTooLong = rawRequest.length > MAX_CHARS;
  const canSubmit =
    trimmedLength >= MIN_NON_WHITESPACE_CHARS && !isTooLong && !isLoading;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setIsLoading(true);
    try {
      const result = await generateBrief({
        raw_request: rawRequest,
        project_hint: projectHint.trim() || null,
      });
      onGenerated(result, projectHint.trim() || null);
    } catch (err) {
      if (err instanceof ApiError) {
        const title =
          err.status === 503
            ? "Gemini API Not Configured (503)"
            : err.status === 502
              ? "Upstream Extraction Error (502)"
              : err.status === 422
                ? "Request Validation Failed (422)"
                : err.status === 0
                  ? "Backend Unreachable"
                  : `Request Failed (${err.status})`;
        setError({ title, message: err.detail });
      } else {
        setError({
          title: "Unexpected Error",
          message:
            err instanceof Error
              ? err.message
              : "Something went wrong while generating the project brief.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  function applySample(text: string, hint: string) {
    setRawRequest(text);
    setProjectHint(hint);
    setError(null);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            New Client Project Request
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Paste unstructured client text below. BriefReady sends it directly to{" "}
            <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs text-slate-800">
              POST /api/briefs/generate
            </code>{" "}
            and verifies every extracted quote against your original input.
          </p>
        </div>
      </div>

      {/* Offline or missing key advisory */}
      {healthStatus === "offline" && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Backend server is not reachable</p>
            <p className="mt-0.5 text-xs text-rose-800">
              Start FastAPI inside <code className="font-mono">backend/</code> with{" "}
              <code className="font-mono">
                python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
              </code>{" "}
              before generating a brief.
            </p>
          </div>
        </div>
      )}

      {healthStatus === "online" && health && !health.config.gemini_configured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">GEMINI_API_KEY is not configured</p>
            <p className="mt-0.5 text-xs text-amber-800">
              Add your API key to <code className="font-mono">backend/.env</code> and
              restart the FastAPI server.
            </p>
          </div>
        </div>
      )}

      {/* Sample text fill helpers (NO mock AI output) */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <Wand2 className="h-3.5 w-3.5" />
          Insert sample text (still calls live AI):
        </span>
        {SAMPLE_REQUEST_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={isLoading}
            onClick={() => applySample(preset.text, preset.hint)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Main form card */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-7"
      >
        <div>
          <label
            htmlFor="project-hint"
            className="block text-xs font-semibold tracking-wide text-slate-700 uppercase"
          >
            Project Context / Client Hint{" "}
            <span className="font-normal text-slate-400 normal-case">(optional)</span>
          </label>
          <input
            id="project-hint"
            type="text"
            maxLength={200}
            value={projectHint}
            disabled={isLoading}
            onChange={(e) => setProjectHint(e.target.value)}
            placeholder="e.g., B2B SaaS onboarding redesign, specialty coffee e-commerce"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="raw-request"
              className="block text-xs font-semibold tracking-wide text-slate-700 uppercase"
            >
              Unstructured Client Request <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-3 text-[11px]">
              <span
                className={
                  isTooLong
                    ? "font-semibold text-rose-600"
                    : isTooShort
                      ? "font-medium text-amber-600"
                      : "text-slate-500"
                }
              >
                {rawRequest.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
                {isTooShort && ` (min ${MIN_NON_WHITESPACE_CHARS} non-whitespace)`}
              </span>
              {rawRequest.length > 0 && !isLoading && (
                <button
                  type="button"
                  onClick={() => {
                    setRawRequest("");
                    setProjectHint("");
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="raw-request"
            rows={12}
            value={rawRequest}
            disabled={isLoading}
            onChange={(e) => {
              setRawRequest(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Paste the client's email, Slack message, meeting notes, or project idea here…"
            className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/40 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:opacity-60"
          />
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Original whitespace and line breaks are preserved verbatim so backend quote
            offsets match your exact input text.
          </p>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-indigo-600" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-indigo-900">
                  Analyzing client request…
                </p>
                <p className="mt-0.5 text-xs text-indigo-700">
                  {LOADING_STAGES[loadingStage]}
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-700"
                style={{ width: `${Math.min(92, (loadingStage + 1) * 24)}%` }}
              />
            </div>
          </div>
        )}

        {/* Error state */}
        {error && !isLoading && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="space-y-1">
              <p className="font-semibold">{error.title}</p>
              <p className="text-xs leading-relaxed text-rose-800">{error.message}</p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            Text input only for MVP · Model:{" "}
            <span className="font-mono text-slate-700">
              {health?.config.gemini_model || "configured in backend/.env"}
            </span>
          </p>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Structured Brief
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
