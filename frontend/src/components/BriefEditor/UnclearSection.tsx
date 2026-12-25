import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Edit3,
  MessageSquarePlus,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import type { ActiveHighlight, UnclearRequirement } from "../../types/brief";
import { generateNextId, isDemotedUnclear } from "../../utils/analysis";
import { EvidenceBadge } from "./EvidenceBadge";

interface UnclearSectionProps {
  items: UnclearRequirement[];
  activeHighlightId: string | null;
  coveredGapIds: Set<string>;
  onInspectHighlight: (highlight: ActiveHighlight) => void;
  onChange: (next: UnclearRequirement[]) => void;
  onPromoteToConfirmed: (item: UnclearRequirement) => void;
  onAddQuestionForGap: (gapId: string, label: string) => void;
}

export function UnclearSection({
  items,
  activeHighlightId,
  coveredGapIds,
  onInspectHighlight,
  onChange,
  onPromoteToConfirmed,
  onAddQuestionForGap,
}: UnclearSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ topic: "", reason: "" });
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState({ topic: "", reason: "" });

  function saveEdit(id: string) {
    if (!draft.topic.trim()) return;
    onChange(
      items.map((item) =>
        item.id === id
          ? { ...item, topic: draft.topic.trim(), reason: draft.reason.trim() }
          : item,
      ),
    );
    setEditingId(null);
  }

  function handleAdd() {
    if (!newItem.topic.trim()) return;
    const nextId = generateNextId(
      "UNC",
      items.map((i) => i.id),
    );
    onChange([
      ...items,
      {
        id: nextId,
        topic: newItem.topic.trim(),
        reason: newItem.reason.trim() || "Flagged as ambiguous during review.",
        manually_added: true,
        evidence: {
          quote: "",
          verified: false,
          match_type: "unverified",
          matched_text: null,
          start_index: null,
          end_index: null,
        },
      },
    ]);
    setNewItem({ topic: "", reason: "" });
    setAdding(false);
  }

  return (
    <section
      id="section-unclear"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
            <AlertTriangle className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Unclear Requirements
            </h2>
            <p className="text-xs text-slate-500">
              Vague wording or unverified claims that require confirmation before locking scope.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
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

      {adding && (
        <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
          <input
            type="text"
            value={newItem.topic}
            onChange={(e) => setNewItem({ ...newItem, topic: e.target.value })}
            placeholder="Ambiguous topic *"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={newItem.reason}
            onChange={(e) => setNewItem({ ...newItem, reason: e.target.value })}
            placeholder="Why is this unclear or risky?"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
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
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Save Item
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          No unclear requirements flagged.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const demoted = isDemotedUnclear(item);
            const isCovered = coveredGapIds.has(item.id);
            const isActive = activeHighlightId === item.id;
            return (
              <div
                key={item.id}
                id={`item-${item.id}`}
                className={`rounded-xl border p-4 transition ${
                  demoted
                    ? "border-rose-200 bg-rose-50/30"
                    : isActive
                      ? "border-indigo-300 bg-indigo-50/20 ring-1 ring-indigo-200"
                      : "border-slate-200/80 bg-amber-50/15"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={draft.topic}
                      onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                    />
                    <textarea
                      rows={2}
                      value={draft.reason}
                      onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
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
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <Check className="h-3 w-3" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white ${
                              demoted ? "bg-rose-600" : "bg-amber-600"
                            }`}
                          >
                            {item.id}
                          </span>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {item.topic}
                          </h3>
                          {demoted && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                              <ShieldAlert className="h-3 w-3" />
                              Demoted (unverified)
                            </span>
                          )}
                          {!isCovered && (
                            <span className="rounded-full border border-amber-300 bg-amber-100/80 px-2 py-0.5 text-[10px] font-medium text-amber-900">
                              No linked question
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {item.reason}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraft({ topic: item.topic, reason: item.reason });
                          }}
                          title="Edit unclear item"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange(items.filter((i) => i.id !== item.id))
                          }
                          title="Remove unclear item"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <EvidenceBadge
                      id={item.id}
                      label={item.topic}
                      section="unclear"
                      evidence={item.evidence}
                      manuallyAdded={item.manually_added}
                      isActive={isActive}
                      onInspect={
                        item.evidence.verified &&
                        item.evidence.start_index !== null &&
                        item.evidence.end_index !== null
                          ? () =>
                              onInspectHighlight({
                                id: item.id,
                                label: item.topic,
                                section: "unclear",
                                start_index: item.evidence.start_index!,
                                end_index: item.evidence.end_index!,
                                verified: true,
                              })
                          : undefined
                      }
                    />

                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onPromoteToConfirmed(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition hover:bg-emerald-50"
                      >
                        <ArrowUpRight className="h-3 w-3" />
                        Promote to Confirmed (manual)
                      </button>
                      {!isCovered && (
                        <button
                          type="button"
                          onClick={() => onAddQuestionForGap(item.id, item.topic)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-medium text-indigo-700 transition hover:bg-indigo-50"
                        >
                          <MessageSquarePlus className="h-3 w-3" />
                          Add clarification question
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
