import { useState } from "react";
import {
  Check,
  CheckSquare,
  Circle,
  Clock,
  Edit3,
  Link2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Deliverable, DeliverableStatus } from "../../types/brief";
import { DELIVERABLE_STATUSES } from "../../types/brief";
import { generateNextId } from "../../utils/analysis";

interface DeliverablesSectionProps {
  items: Deliverable[];
  availableRequirementIds: string[];
  onChange: (next: Deliverable[]) => void;
  onJumpToRequirement: (id: string) => void;
}

export function DeliverablesSection({
  items,
  availableRequirementIds,
  onChange,
  onJumpToRequirement,
}: DeliverablesSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    title: string;
    description: string;
    status: DeliverableStatus;
    linked_requirement_ids: string[];
  }>({ title: "", description: "", status: "pending", linked_requirement_ids: [] });

  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState<{
    title: string;
    description: string;
    linked_requirement_ids: string[];
  }>({ title: "", description: "", linked_requirement_ids: [] });

  const completedCount = items.filter((i) => i.status === "completed").length;
  const pct = items.length === 0 ? 0 : Math.round((completedCount / items.length) * 100);

  function cycleStatus(item: Deliverable) {
    const order: DeliverableStatus[] = ["pending", "in_progress", "completed"];
    const nextStatus = order[(order.indexOf(item.status) + 1) % order.length];
    onChange(items.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i)));
  }

  function toggleLink(list: string[], id: string): string[] {
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  }

  function saveEdit(id: string) {
    if (!draft.title.trim()) return;
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              title: draft.title.trim(),
              description: draft.description.trim(),
              status: draft.status,
              linked_requirement_ids: draft.linked_requirement_ids,
            }
          : item,
      ),
    );
    setEditingId(null);
  }

  function handleAdd() {
    if (!newItem.title.trim()) return;
    const nextId = generateNextId(
      "DEL",
      items.map((i) => i.id),
    );
    onChange([
      ...items,
      {
        id: nextId,
        title: newItem.title.trim(),
        description: newItem.description.trim() || "Custom deliverable.",
        status: "pending",
        linked_requirement_ids: newItem.linked_requirement_ids,
        is_custom: true,
      },
    ]);
    setNewItem({ title: "", description: "", linked_requirement_ids: [] });
    setAdding(false);
  }

  return (
    <section
      id="section-deliverables"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <CheckSquare className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Deliverables Checklist
            </h2>
            <p className="text-xs text-slate-500">
              Click status icons to progress items; chips trace directly to source requirements.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            {completedCount}/{items.length} done ({pct}%)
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

      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {adding && (
        <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
          <input
            type="text"
            value={newItem.title}
            onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
            placeholder="Deliverable title *"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            placeholder="Expected output description"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          {availableRequirementIds.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-slate-600">
                Link to requirements:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {availableRequirementIds.map((reqId) => {
                  const selected = newItem.linked_requirement_ids.includes(reqId);
                  return (
                    <button
                      key={reqId}
                      type="button"
                      onClick={() =>
                        setNewItem({
                          ...newItem,
                          linked_requirement_ids: toggleLink(
                            newItem.linked_requirement_ids,
                            reqId,
                          ),
                        })
                      }
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                        selected
                          ? "bg-indigo-600 text-white"
                          : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {reqId}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Save Deliverable
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          No deliverables yet.
        </p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition ${
                  item.status === "completed"
                    ? "border-emerald-200/80 bg-emerald-50/25"
                    : "border-slate-200/80 bg-slate-50/30"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium sm:col-span-2"
                      />
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            status: e.target.value as DeliverableStatus,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        {DELIVERABLE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s.replace("_", " ")}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={draft.description}
                      onChange={(e) =>
                        setDraft({ ...draft, description: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    {availableRequirementIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {availableRequirementIds.map((reqId) => {
                          const selected = draft.linked_requirement_ids.includes(reqId);
                          return (
                            <button
                              key={reqId}
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  linked_requirement_ids: toggleLink(
                                    draft.linked_requirement_ids,
                                    reqId,
                                  ),
                                })
                              }
                              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold transition ${
                                selected
                                  ? "bg-indigo-600 text-white"
                                  : "bg-white text-slate-600 ring-1 ring-slate-200"
                              }`}
                            >
                              {reqId}
                            </button>
                          );
                        })}
                      </div>
                    )}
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
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => cycleStatus(item)}
                      title={`Status: ${item.status.replace("_", " ")} (click to change)`}
                      className="mt-0.5 shrink-0 transition hover:scale-105"
                    >
                      {item.status === "completed" ? (
                        <CheckSquare className="h-5 w-5 text-emerald-600" />
                      ) : item.status === "in_progress" ? (
                        <Clock className="h-5 w-5 text-indigo-600" />
                      ) : (
                        <Circle className="h-5 w-5 text-slate-300 hover:text-indigo-500" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700">
                          {item.id}
                        </span>
                        <h3
                          className={`text-sm font-semibold ${
                            item.status === "completed"
                              ? "text-slate-500 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {item.title}
                        </h3>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 capitalize ring-1 ring-slate-200/80">
                          {item.status.replace("_", " ")}
                        </span>
                        {item.is_custom && (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {item.linked_requirement_ids.length > 0 ? (
                          <>
                            <Link2 className="h-3 w-3 text-slate-400" />
                            {item.linked_requirement_ids.map((reqId) => (
                              <button
                                key={reqId}
                                type="button"
                                onClick={() => onJumpToRequirement(reqId)}
                                className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200 transition hover:bg-indigo-50"
                              >
                                {reqId}
                              </button>
                            ))}
                          </>
                        ) : (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                            Unlinked deliverable
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setDraft({
                            title: item.title,
                            description: item.description,
                            status: item.status,
                            linked_requirement_ids: [...item.linked_requirement_ids],
                          });
                        }}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange(items.filter((i) => i.id !== item.id))}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
