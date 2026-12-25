import { useState } from "react";
import {
  Check,
  Edit3,
  HelpCircle,
  MessageSquarePlus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { MissingRequirement, PriorityLevel } from "../../types/brief";
import { PRIORITY_LEVELS } from "../../types/brief";
import {
  generateNextId,
  getMissingAreaBadgeClass,
  sortByPriority,
} from "../../utils/analysis";

interface MissingSectionProps {
  items: MissingRequirement[];
  coveredGapIds: Set<string>;
  answeredGapIds: Set<string>;
  onChange: (next: MissingRequirement[]) => void;
  onAddQuestionForGap: (gapId: string, area: string) => void;
}

export function MissingSection({
  items,
  coveredGapIds,
  answeredGapIds,
  onChange,
  onAddQuestionForGap,
}: MissingSectionProps) {
  const [filter, setFilter] = useState<"all" | PriorityLevel>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    area: string;
    description: string;
    impact: string;
    priority: PriorityLevel;
  }>({ area: "", description: "", impact: "", priority: "high" });
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState<{
    area: string;
    description: string;
    impact: string;
    priority: PriorityLevel;
  }>({ area: "", description: "", impact: "", priority: "high" });

  const sorted = sortByPriority(items);
  const visible = filter === "all" ? sorted : sorted.filter((i) => i.priority === filter);

  function saveEdit(id: string) {
    if (!draft.area.trim()) return;
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              area: draft.area.trim(),
              description: draft.description.trim(),
              impact: draft.impact.trim(),
              priority: draft.priority,
            }
          : item,
      ),
    );
    setEditingId(null);
  }

  function handleAdd() {
    if (!newItem.area.trim()) return;
    const nextId = generateNextId(
      "MIS",
      items.map((i) => i.id),
    );
    onChange([
      ...items,
      {
        id: nextId,
        area: newItem.area.trim(),
        description: newItem.description.trim() || "Not specified in client request.",
        impact: newItem.impact.trim() || "Creates scope or estimation uncertainty.",
        priority: newItem.priority,
      },
    ]);
    setNewItem({ area: "", description: "", impact: "", priority: "high" });
    setAdding(false);
  }

  return (
    <section
      id="section-missing"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <HelpCircle className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Missing Information
            </h2>
            <p className="text-xs text-slate-500">
              Sorted intelligently by decision risk (High → Medium → Low).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
            {items.length}
          </span>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Priority filter chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(["all", "high", "medium", "low"] as const).map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setFilter(level)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition ${
              filter === level
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {level}
            {level !== "all" &&
              ` (${items.filter((i) => i.priority === level).length})`}
          </button>
        ))}
      </div>

      {adding && (
        <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={newItem.area}
              onChange={(e) => setNewItem({ ...newItem, area: e.target.value })}
              placeholder="Missing area (e.g., Security, Budget) *"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              value={newItem.priority}
              onChange={(e) =>
                setNewItem({ ...newItem, priority: e.target.value as PriorityLevel })
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm capitalize"
            >
              {PRIORITY_LEVELS.map((p) => (
                <option key={p} value={p}>
                  {p} priority
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            placeholder="What is missing?"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newItem.impact}
            onChange={(e) => setNewItem({ ...newItem, impact: e.target.value })}
            placeholder="Why does it matter (scope/cost/delivery risk)?"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAdd}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Save Missing Item
            </button>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          No missing information items match this filter.
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => {
            const isEditing = editingId === item.id;
            const isCovered = coveredGapIds.has(item.id);
            const isAnswered = answeredGapIds.has(item.id);
            return (
              <div
                key={item.id}
                id={`item-${item.id}`}
                className={`rounded-xl border p-4 transition ${
                  isAnswered
                    ? "border-emerald-200 bg-emerald-50/25"
                    : "border-slate-200/80 bg-slate-50/30"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={draft.area}
                        onChange={(e) => setDraft({ ...draft, area: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium sm:col-span-2"
                      />
                      <select
                        value={draft.priority}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            priority: e.target.value as PriorityLevel,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs capitalize"
                      >
                        {PRIORITY_LEVELS.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={draft.description}
                      onChange={(e) =>
                        setDraft({ ...draft, description: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <input
                      type="text"
                      value={draft.impact}
                      onChange={(e) => setDraft({ ...draft, impact: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        <X className="h-3 w-3" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                          {item.id}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {item.area}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${getMissingAreaBadgeClass(item.priority)}`}
                        >
                          {item.priority}
                        </span>
                        {isAnswered ? (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Answer recorded
                          </span>
                        ) : !isCovered ? (
                          <span className="rounded-full border border-amber-300 bg-amber-100/80 px-2 py-0.5 text-[10px] font-medium text-amber-900">
                            Uncovered gap
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraft({
                              area: item.area,
                              description: item.description,
                              impact: item.impact,
                              priority: item.priority,
                            });
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange(items.filter((i) => i.id !== item.id))
                          }
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-700">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-600">Impact:</span>{" "}
                      {item.impact}
                    </p>

                    {!isCovered && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => onAddQuestionForGap(item.id, item.area)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-50"
                        >
                          <MessageSquarePlus className="h-3 w-3" />
                          Add clarification question
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
