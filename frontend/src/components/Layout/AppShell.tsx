import type { ReactNode } from "react";
import {
  FileText,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type { HealthResponse } from "../../types/health";

export type AppRoute = "home" | "new" | "workspace";

interface AppShellProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  hasActiveBrief: boolean;
  activeBriefTitle?: string;
  health: HealthResponse | null;
  healthStatus: "loading" | "online" | "offline";
  onRefreshHealth: () => void;
  children: ReactNode;
}

export function AppShell({
  route,
  onNavigate,
  hasActiveBrief,
  activeBriefTitle,
  health,
  healthStatus,
  onRefreshHealth,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="group flex shrink-0 items-center gap-3 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20 transition group-hover:scale-[1.02]">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold tracking-[0.14em] text-indigo-600 uppercase">
                  NEXORA
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  BriefReady
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                AI Project Brief Generator
              </p>
            </div>
          </button>

          {/* Center nav */}
          <nav className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/70 p-1">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                route === "home"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("new")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                route === "new"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">New Brief</span>
            </button>
            {hasActiveBrief && (
              <button
                type="button"
                onClick={() => onNavigate("workspace")}
                title={activeBriefTitle || "Active Brief Workspace"}
                className={`inline-flex max-w-[160px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  route === "workspace"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden truncate sm:inline">Workspace</span>
              </button>
            )}
          </nav>

          {/* Right status pill */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onRefreshHealth}
              title="Refresh FastAPI backend health status"
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                healthStatus === "online"
                  ? health?.config.gemini_configured
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70"
                    : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70"
                  : healthStatus === "offline"
                    ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/70"
                    : "border-slate-200 bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  healthStatus === "online"
                    ? health?.config.gemini_configured
                      ? "bg-emerald-500"
                      : "bg-amber-500"
                    : healthStatus === "offline"
                      ? "bg-rose-500"
                      : "animate-pulse bg-slate-400"
                }`}
              />
              <span className="hidden md:inline">
                {healthStatus === "online"
                  ? health?.config.gemini_configured
                    ? `API Ready · ${health.config.gemini_model}`
                    : "API Online · Key Missing"
                  : healthStatus === "offline"
                    ? "Backend Offline"
                    : "Checking API…"}
              </span>
              <span className="md:hidden">
                {healthStatus === "online"
                  ? "Online"
                  : healthStatus === "offline"
                    ? "Offline"
                    : "…"}
              </span>
              <RefreshCw className="h-3 w-3 opacity-60" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {children}
      </main>
    </div>
  );
}
