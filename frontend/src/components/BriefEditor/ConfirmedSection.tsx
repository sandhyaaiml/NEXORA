import { useState } from "react";
import { Check, CheckCircle2, Edit3, Plus, Trash2, X } from "lucide-react";
import type {
  ActiveHighlight,
  ConfirmedRequirement,
  RequirementCategory,
} from "../../types/brief";
import { REQUIREMENT_CATEGORIES } from "../../types/brief";
import { generateNextId } from "../../utils/analysis";
import { EvidenceBadge } from "./EvidenceBadge";

interface ConfirmedSectionProps {
  items: ConfirmedRequirement[];
  activeHighlightId: string | null;
  onInspectHighlight: (highlight: ActiveHighlight) => void;
  onChange: (next: ConfirmedRequirement[]) => void;
}

export function ConfirmedSection({
  items,
  activeHighlightId,
  onInspectHighlight,
  onChange,
}: ConfirmedSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    title: string;
    description: string;
    category: RequirementCategory;
  }>({ title: "", description: "", category: "functional" });

  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState<{
    title: string;
    description: string;
    category: RequirementCategory;
    note: string;
  }>({ title: "", description: "", category: "functional", note: "" });

  function startEdit(item: ConfirmedRequirement) {
    setEditingId(item.id);
    setDraft({
      title: item.title,
      description: item.description,
      category: item.category,
    });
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
              category: draft.category,
            }
          : item,
      ),
    );
    setEditingId(null);
  }

  function handleAdd() {
    if (!newItem.title.trim()) return;
    const nextId = generateNextId(
      "REQ",
      items.map((i) => i.id),
    );
    onChange([
      ...items,
      {
        id: nextId,
        title: newItem.title.trim(),
        description: newItem.description.trim() || "Added manually during brief review.",
        category: newItem.category,
        manually_added: true,
        evidence: {
          quote: newItem.note.trim(),
          verified: false,
          match_type: "unverified",
          matched_text: null,
          start_index: null,
          end_index: null,
        },
      },
    ]);
    setNewItem({ title: "", description: "", category: "functional", note: "" });
    setAdding(false);
  }

  return (
    <section
      id="section-confirmed"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Confirmed Requirements
            </h2>
            <p className="text-xs text-slate-500">
              Explicitly stated requirements backed by verified quotes or manual approval.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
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
        <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={newItem.title}
              onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
              placeholder="Requirement title *"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-2"
            />
            <select
              value={newItem.category}
              onChange={(e) =>
                setNewItem({
                  ...newItem,
                  category: e.target.value as RequirementCategory,
                })
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              {REQUIREMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={newItem.description}
            onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
            placeholder="Requirement description"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={newItem.note}
            onChange={(e) => setNewItem({ ...newItem, note: e.target.value })}
            placeholder="Optional reviewer note or source reference"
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
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Save Requirement
            </button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          No confirmed requirements yet.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const isActive = activeHighlightId === item.id;
            return (
              <div
                key={item.id}
                id={`item-${item.id}`}
                className={`rounded-xl border p-4 transition ${
                  isActive
                    ? "border-indigo-300 bg-indigo-50/20 ring-1 ring-indigo-200"
                    : "border-slate-200/80 bg-slate-50/30"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium sm:col-span-2"
                      />
                      <select
                        value={draft.category}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            category: e.target.value as RequirementCategory,
                          })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        {REQUIREMENT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat.replace("_", " ")}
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
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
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
                          <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                            {item.id}
                          </span>
                          <h3 className="text-sm font-semibold text-slate-900">
                            {item.title}
                          </h3>
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 capitalize">
                            {item.category.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {item.description}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          title="Edit requirement"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChange(items.filter((i) => i.id !== item.id))
                          }
                          title="Remove requirement"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <EvidenceBadge
                      id={item.id}
                      label={item.title}
                      section="confirmed"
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
                                label: item.title,
                                section: "confirmed",
                                start_index: item.evidence.start_index!,
                                end_index: item.evidence.end_index!,
                                verified: true,
                              })
                          : undefined
                      }
                    />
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
