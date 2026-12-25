import { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { fetchHealth } from "./api/client";
import { AppShell, type AppRoute } from "./components/Layout/AppShell";
import { HomePage } from "./pages/HomePage";
import { RequestInputPage } from "./pages/RequestInputPage";
import { WorkspacePage } from "./pages/WorkspacePage";
import type {
  GenerateBriefResponse,
  ProjectBriefData,
  SessionBriefRecord,
} from "./types/brief";
import type { HealthResponse } from "./types/health";

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>("home");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthStatus, setHealthStatus] = useState<"loading" | "online" | "offline">(
    "loading",
  );

  // In-memory session list only (Supabase CRUD persistence is planned for a later phase).
  const [sessionBriefs, setSessionBriefs] = useState<SessionBriefRecord[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const checkHealth = useCallback(async () => {
    setHealthStatus("loading");
    try {
      const data = await fetchHealth();
      setHealth(data);
      setHealthStatus("online");
    } catch {
      setHealth(null);
      setHealthStatus("offline");
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const activeRecord =
    sessionBriefs.find((record) => record.session_id === activeSessionId) ?? null;

  function handleGenerated(
    response: GenerateBriefResponse,
    projectHint: string | null,
  ) {
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `brief-${Date.now()}`;

    const record: SessionBriefRecord = {
      session_id: id,
      project_hint: projectHint,
      raw_request: response.raw_request,
      original_brief: deepClone(response.brief),
      current_brief: deepClone(response.brief),
      verification_summary: response.verification_summary,
      model_used: response.model_used,
      generated_at: response.generated_at,
      last_edited_at: response.generated_at,
    };

    setSessionBriefs((prev) => [record, ...prev]);
    setActiveSessionId(id);
    setRoute("workspace");
    notify(
      `Brief generated via ${response.model_used} (${response.verification_summary.verified_quotes}/${response.verification_summary.total_quotes} quotes verified).`,
    );
  }

  function handleUpdateActiveBrief(nextBrief: ProjectBriefData) {
    if (!activeSessionId) return;
    const now = new Date().toISOString();
    setSessionBriefs((prev) =>
      prev.map((record) =>
        record.session_id === activeSessionId
          ? { ...record, current_brief: nextBrief, last_edited_at: now }
          : record,
      ),
    );
  }

  function handleResetActiveBrief() {
    if (!activeSessionId) return;
    setSessionBriefs((prev) =>
      prev.map((record) =>
        record.session_id === activeSessionId
          ? {
              ...record,
              current_brief: deepClone(record.original_brief),
              last_edited_at: new Date().toISOString(),
            }
          : record,
      ),
    );
    notify("Reverted brief to the original AI-generated snapshot.");
  }

  function handleDeleteBrief(sessionId: string) {
    setSessionBriefs((prev) => prev.filter((r) => r.session_id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      if (route === "workspace") setRoute("home");
    }
    notify("Removed brief from current session.");
  }

  return (
    <AppShell
      route={route}
      onNavigate={(nextRoute) => {
        if (nextRoute === "workspace" && !activeRecord) {
          setRoute("home");
          return;
        }
        setRoute(nextRoute);
      }}
      hasActiveBrief={Boolean(activeRecord)}
      activeBriefTitle={activeRecord?.current_brief.title}
      health={health}
      healthStatus={healthStatus}
      onRefreshHealth={() => void checkHealth()}
    >
      {route === "home" && (
        <HomePage
          health={health}
          healthStatus={healthStatus}
          sessionBriefs={sessionBriefs}
          onStartNewBrief={() => setRoute("new")}
          onOpenBrief={(id) => {
            setActiveSessionId(id);
            setRoute("workspace");
          }}
          onDeleteBrief={handleDeleteBrief}
        />
      )}

      {route === "new" && (
        <RequestInputPage
          health={health}
          healthStatus={healthStatus}
          onBack={() => setRoute("home")}
          onGenerated={handleGenerated}
        />
      )}

      {route === "workspace" && activeRecord && (
        <WorkspacePage
          record={activeRecord}
          onUpdateBrief={handleUpdateActiveBrief}
          onResetToOriginal={handleResetActiveBrief}
          onBackToDashboard={() => setRoute("home")}
          onStartNewBrief={() => setRoute("new")}
          onNotify={notify}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          className="no-print fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </AppShell>
  );
}
