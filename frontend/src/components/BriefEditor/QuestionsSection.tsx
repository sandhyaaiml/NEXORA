import { useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  Link2,
  MessageSquare,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  ClarificationQuestion,
  PriorityLevel,
  ProjectBriefData,
} from "../../types/brief";
import { PRIORITY_LEVELS } from "../../types/brief";
import {
  findGapLabel,
  formatQuestionsForSharing,
  generateNextId,
  getMissingAreaBadgeClass,
  getUnresolvedGapOptions,
  sortByPriority,
} from "../../utils/analysis";

interface QuestionsSectionProps {
  brief: ProjectBriefData;
  onChange: (next: ClarificationQuestion[]) => void;
  onJumpToItem: (id: string) => void;
  onNotify: (message: string) => void;
}

export function QuestionsSection({
  brief,
  onChange,
  onJumpToItem,
  onNotify,
}: QuestionsSectionProps) {
  const items = brief.clarification_questions;
  const gapOptions = getUnresolvedGapOptions(brief);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    question: string;
    priority: PriorityLevel;
    related_gap_id: string;
    why_it_matters: string;
  }>({ question: "", priority: "high", related_gap_id: "", why_it_matters: "" });

  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState<{
    question: string;
    priority: PriorityLevel;
    related_gap_id: string;
    why_it_matters: string;
  }>({ question: "", priority: "high", related_gap_id: "", why_it_matters: "" });

  const sorted = sortByPriority(items);
  const answeredCount = items.filter((q) => q.answer.trim().length > 0).length;

  async function copyAllQuestions() {
    try {
      await navigator.clipboard.writeText(
        formatQuestionsForSharing(brief.title, items),
      );
      onNotify("Clarification questions copied to clipboard.");
    } catch {
      onNotify("Unable to access clipboard — copy manually from Preview.");
    }
  }

  function saveEdit(id: string) {
    if (!draft.question.trim()) return;
    onChange(
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              question: draft.question.trim(),
              priority: draft.priority,
              related_gap_id: draft.related_gap_id || null,
              why_it_matters: draft.why_it_matters.trim(),
            }
          : item,
      ),
    );
    setEditingId(null);
  }

  function handleAdd() {
    if (!newItem.question.trim()) return;
    const nextId = generateNextId(
      "Q",
      items.map((i) => i.id),
    );
    onChange([
      ...items,
      {
        id: nextId,
        question: newItem.question.trim(),
        priority: newItem.priority,
        related_gap_id: newItem.related_gap_id || null,
        why_it_matters:
          newItem.why_it_matters.trim() ||
          "Clarifies scope, estimate, and delivery risk.",
        answer: "",
      },
    ]);
    setNewItem({ question: "", priority: "high", related_gap_id: "", why_it_matters: "" });
    setAdding(false);
  }

  return (
    <section
      id="section-questions"
      className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
            <MessageSquare className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Clarification Questions
            </h2>
            <p className="text-xs text-slate-500">
              Prioritized client questions linked to unclear and missing scope items.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
            {answeredCount}/{items.length} answered
          </span>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => void copyAllQuestions()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy for Client
            </button>
          )}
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
        <div className="space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/40 p-4">
          <textarea
            rows={2}
            value={newItem.question}
            onChange={(e) => setNewItem({ ...newItem, question: e.target.value })}
            placeholder="Question for the client *"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value={newItem.priority}
              onChange={(e) =>
                setNewItem({ ...newItem, priority: e.target.value as PriorityLevel })
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs capitalize"
            >
              {PRIORITY_LEVELS.map((p) => (
                <option key={p} value={p}>
                  {p} priority
                </option>
              ))}
            </select>
            <select
              value={newItem.related_gap_id}
              onChange={(e) =>
                setNewItem({ ...newItem, related_gap_id: e.target.value })
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              <option value="">No linked gap</option>
              {gapOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newItem.why_it_matters}
            onChange={(e) => setNewItem({ ...newItem, why_it_matters: e.target.value })}
            placeholder="Why this answer matters"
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
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
            >
              Save Question
            </button>
          </div>
        </div>
      )}

      {sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
          No clarification questions yet.
        </p>
      ) : (
        <div className="space-y-3">
          {sorted.map((item) => {
            const isEditing = editingId === item.id;
            const gapLabel = findGapLabel(brief, item.related_gap_id);
            return (
              <div
                key={item.id}
                className={`rounded-xl border p-4 transition ${
                  item.answer.trim()
                    ? "border-emerald-200/80 bg-emerald-50/20"
                    : "border-slate-200/80 bg-slate-50/30"
                }`}
              >
                {isEditing ? (
                  <div className="space-y-2.5">
                    <textarea
                      rows={2}
                      value={draft.question}
                      onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                      <select
                        value={draft.related_gap_id}
                        onChange={(e) =>
                          setDraft({ ...draft, related_gap_id: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      >
                        <option value="">No linked gap</option>
                        {gapOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={draft.why_it_matters}
                      onChange={(e) =>
                        setDraft({ ...draft, why_it_matters: e.target.value })
                      }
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
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Check className="h-3 w-3" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-violet-600 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                          {item.id}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${getMissingAreaBadgeClass(item.priority)}`}
                        >
                          {item.priority}
                        </span>
                        {item.related_gap_id && gapLabel && (
                          <button
                            type="button"
                            onClick={() => onJumpToItem(item.related_gap_id!)}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-700 transition hover:bg-indigo-50"
                          >
                            <Link2 className="h-3 w-3" />
                            {gapLabel}
                          </button>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setDraft({
                              question: item.question,
                              priority: item.priority,
                              related_gap_id: item.related_gap_id || "",
                              why_it_matters: item.why_it_matters,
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

                    <p className="text-sm font-medium leading-relaxed text-slate-900">
                      {item.question}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-600">
                        Why it matters:
                      </span>{" "}
                      {item.why_it_matters}
                    </p>

                    {/* Editable client answer field */}
                    <div className="pt-1">
                      <label
                        htmlFor={`answer-${item.id}`}
                        className="block text-[10px] font-semibold tracking-wide text-slate-500 uppercase"
                      >
                        Client Response / Internal Note
                      </label>
                      <textarea
                        id={`answer-${item.id}`}
                        rows={item.answer.length > 80 ? 2 : 1}
                        value={item.answer}
                        onChange={(e) =>
                          onChange(
                            items.map((q) =>
                              q.id === item.id ? { ...q, answer: e.target.value } : q,
                            ),
                          )
                        }
                        placeholder="Record the client's answer here to mark this decision resolved…"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 focus:outline-none"
                      />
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
