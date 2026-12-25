import type {
  ClarificationQuestion,
  Deliverable,
  MissingRequirement,
  PriorityLevel,
  ProjectBriefData,
  UnclearRequirement,
  VerificationSummary,
} from "../types/brief";

const PRIORITY_WEIGHT: Record<PriorityLevel, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

export interface PrioritizedDecisionItem {
  id: string;
  kind: "missing" | "unclear" | "demoted";
  title: string;
  description: string;
  impact: string;
  priority: PriorityLevel;
  score: number;
  linkedQuestions: ClarificationQuestion[];
  linkedDeliverables: Deliverable[];
  answered: boolean;
  coveredByQuestion: boolean;
}

export interface DependencyCoverageReport {
  totalGaps: number;
  coveredGaps: number;
  uncoveredGaps: PrioritizedDecisionItem[];
  unlinkedDeliverables: Deliverable[];
  brokenDeliverableRefs: Array<{ deliverableId: string; missingRefId: string }>;
  requirementsWithoutDeliverables: string[];
  readinessScore: number; // 0-100 deterministic heuristic based on real state
}

export interface ScopeDiffItem {
  section: string;
  id: string;
  change: "added" | "removed" | "modified" | "promoted";
  label: string;
  details: string;
}

export interface ScopeComparisonSummary {
  hasChanges: boolean;
  items: ScopeDiffItem[];
  counts: {
    confirmedDelta: number;
    unclearDelta: number;
    missingDelta: number;
    deliverablesDelta: number;
    questionsDelta: number;
    answeredQuestions: number;
    completedDeliverables: number;
    totalEdits: number;
  };
}

export function isDemotedUnclear(item: UnclearRequirement): boolean {
  return (
    !item.evidence.verified &&
    item.reason.toLowerCase().includes("demoted from confirmed")
  );
}

export function sortByPriority<T extends { priority: PriorityLevel }>(items: T[]): T[] {
  return [...items].sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
}

export function computeLiveVerificationSummary(
  brief: ProjectBriefData,
  originalSummary: VerificationSummary,
): VerificationSummary {
  let total = 0;
  let verified = 0;
  let unverified = 0;

  for (const req of brief.confirmed_requirements) {
    if (req.manually_added) continue;
    total += 1;
    if (req.evidence.verified) verified += 1;
    else unverified += 1;
  }
  for (const unc of brief.unclear_requirements) {
    if (unc.manually_added) continue;
    total += 1;
    if (unc.evidence.verified) verified += 1;
    else unverified += 1;
  }

  return {
    total_quotes: total,
    verified_quotes: verified,
    unverified_quotes: unverified,
    demoted_to_unclear: originalSummary.demoted_to_unclear,
  };
}

/**
 * Deterministic missing-decision prioritisation engine.
 * Combines stated priority, unverified/demoted status, deliverable impact,
 * and whether a linked clarification question already exists or has an answer.
 */
export function buildPrioritizedDecisions(
  brief: ProjectBriefData,
): PrioritizedDecisionItem[] {
  const items: PrioritizedDecisionItem[] = [];

  for (const miss of brief.missing_requirements) {
    const linkedQuestions = brief.clarification_questions.filter(
      (q) => q.related_gap_id === miss.id,
    );
    const linkedDeliverables = brief.deliverables.filter((d) =>
      d.linked_requirement_ids.includes(miss.id),
    );
    const answered =
      linkedQuestions.length > 0 &&
      linkedQuestions.every((q) => q.answer.trim().length > 0);
    const baseScore = PRIORITY_WEIGHT[miss.priority] * 30;
    const score =
      baseScore +
      (linkedQuestions.length === 0 ? 15 : 0) +
      linkedDeliverables.length * 8 -
      (answered ? 50 : 0);

    items.push({
      id: miss.id,
      kind: "missing",
      title: miss.area,
      description: miss.description,
      impact: miss.impact,
      priority: miss.priority,
      score: Math.max(0, score),
      linkedQuestions,
      linkedDeliverables,
      answered,
      coveredByQuestion: linkedQuestions.length > 0,
    });
  }

  for (const unc of brief.unclear_requirements) {
    const demoted = isDemotedUnclear(unc);
    const linkedQuestions = brief.clarification_questions.filter(
      (q) => q.related_gap_id === unc.id,
    );
    const linkedDeliverables = brief.deliverables.filter((d) =>
      d.linked_requirement_ids.includes(unc.id),
    );
    const answered =
      linkedQuestions.length > 0 &&
      linkedQuestions.every((q) => q.answer.trim().length > 0);
    const priority: PriorityLevel =
      demoted || linkedDeliverables.length > 0 ? "high" : "medium";
    const baseScore = PRIORITY_WEIGHT[priority] * 30;
    const score =
      baseScore +
      (demoted ? 20 : 0) +
      (linkedQuestions.length === 0 ? 12 : 0) +
      linkedDeliverables.length * 8 -
      (answered ? 50 : 0);

    items.push({
      id: unc.id,
      kind: demoted ? "demoted" : "unclear",
      title: unc.topic,
      description: unc.reason,
      impact: demoted
        ? "Proposed requirement lacked verifiable quote evidence; confirm directly with client."
        : linkedDeliverables.length > 0
          ? `Affects ${linkedDeliverables.length} linked deliverable(s) until clarified.`
          : "Ambiguous wording increases revision and scope-creep risk.",
      priority,
      score: Math.max(0, score),
      linkedQuestions,
      linkedDeliverables,
      answered,
      coveredByQuestion: linkedQuestions.length > 0,
    });
  }

  return items.sort((a, b) => b.score - a.score);
}

/**
 * Deterministic dependency & coverage analysis across requirements, gaps,
 * deliverables, and clarification questions.
 */
export function buildDependencyCoverage(
  brief: ProjectBriefData,
): DependencyCoverageReport {
  const decisions = buildPrioritizedDecisions(brief);
  const uncoveredGaps = decisions.filter((d) => !d.coveredByQuestion && !d.answered);
  const coveredGaps = decisions.length - uncoveredGaps.length;

  const knownIds = new Set<string>([
    ...brief.confirmed_requirements.map((r) => r.id),
    ...brief.unclear_requirements.map((u) => u.id),
    ...brief.missing_requirements.map((m) => m.id),
  ]);

  const unlinkedDeliverables: Deliverable[] = [];
  const brokenDeliverableRefs: Array<{ deliverableId: string; missingRefId: string }> = [];
  const coveredRequirementIds = new Set<string>();

  for (const del of brief.deliverables) {
    if (del.linked_requirement_ids.length === 0) {
      unlinkedDeliverables.push(del);
    }
    for (const refId of del.linked_requirement_ids) {
      coveredRequirementIds.add(refId);
      if (!knownIds.has(refId)) {
        brokenDeliverableRefs.push({ deliverableId: del.id, missingRefId: refId });
      }
    }
  }

  const requirementsWithoutDeliverables = brief.confirmed_requirements
    .filter((req) => !coveredRequirementIds.has(req.id))
    .map((req) => req.id);

  // Transparent deterministic readiness score:
  // - 50 pts for confirmed quote grounding ratio (or 50 if none manually unverified)
  // - 30 pts for gap coverage / answered ratio
  // - 20 pts for requirement -> deliverable traceability
  const aiConfirmed = brief.confirmed_requirements.filter((r) => !r.manually_added);
  const verifiedRatio =
    aiConfirmed.length === 0
      ? 1
      : aiConfirmed.filter((r) => r.evidence.verified).length / aiConfirmed.length;

  const gapResolutionRatio =
    decisions.length === 0
      ? 1
      : decisions.reduce((acc, d) => {
          if (d.answered) return acc + 1;
          if (d.coveredByQuestion) return acc + 0.5;
          return acc;
        }, 0) / decisions.length;

  const traceabilityRatio =
    brief.confirmed_requirements.length === 0
      ? 1
      : (brief.confirmed_requirements.length - requirementsWithoutDeliverables.length) /
        brief.confirmed_requirements.length;

  const readinessScore = Math.round(
    verifiedRatio * 50 + gapResolutionRatio * 30 + traceabilityRatio * 20,
  );

  return {
    totalGaps: decisions.length,
    coveredGaps,
    uncoveredGaps,
    unlinkedDeliverables,
    brokenDeliverableRefs,
    requirementsWithoutDeliverables,
    readinessScore: Math.max(0, Math.min(100, readinessScore)),
  };
}

/**
 * Compares the immutable original Gemini extraction against the user's edited brief.
 */
export function compareBriefVersions(
  original: ProjectBriefData,
  current: ProjectBriefData,
): ScopeComparisonSummary {
  const items: ScopeDiffItem[] = [];

  if (original.title !== current.title) {
    items.push({
      section: "Overview",
      id: "TITLE",
      change: "modified",
      label: "Project Title",
      details: `"${original.title}" → "${current.title}"`,
    });
  }
  if (original.summary !== current.summary) {
    items.push({
      section: "Overview",
      id: "SUMMARY",
      change: "modified",
      label: "Executive Summary",
      details: "Summary text was edited.",
    });
  }

  // Confirmed requirements
  const origConfirmed = new Map(original.confirmed_requirements.map((r) => [r.id, r]));
  const currConfirmed = new Map(current.confirmed_requirements.map((r) => [r.id, r]));
  const origUnclearIds = new Set(original.unclear_requirements.map((u) => u.id));

  for (const [id, curr] of currConfirmed) {
    const prev = origConfirmed.get(id);
    if (!prev) {
      items.push({
        section: "Confirmed",
        id,
        change: origUnclearIds.has(id) ? "promoted" : "added",
        label: curr.title,
        details: origUnclearIds.has(id)
          ? "Manually promoted from Unclear Requirements."
          : "Added manually in brief editor.",
      });
    } else if (
      prev.title !== curr.title ||
      prev.description !== curr.description ||
      prev.category !== curr.category
    ) {
      items.push({
        section: "Confirmed",
        id,
        change: "modified",
        label: curr.title,
        details: "Title, description, or category updated.",
      });
    }
  }
  for (const [id, prev] of origConfirmed) {
    if (!currConfirmed.has(id)) {
      items.push({
        section: "Confirmed",
        id,
        change: "removed",
        label: prev.title,
        details: "Removed from confirmed scope.",
      });
    }
  }

  // Unclear requirements
  const origUnclear = new Map(original.unclear_requirements.map((u) => [u.id, u]));
  const currUnclear = new Map(current.unclear_requirements.map((u) => [u.id, u]));
  for (const [id, curr] of currUnclear) {
    const prev = origUnclear.get(id);
    if (!prev) {
      items.push({
        section: "Unclear",
        id,
        change: "added",
        label: curr.topic,
        details: "Added as an unclear requirement.",
      });
    } else if (prev.topic !== curr.topic || prev.reason !== curr.reason) {
      items.push({
        section: "Unclear",
        id,
        change: "modified",
        label: curr.topic,
        details: "Topic or ambiguity note updated.",
      });
    }
  }
  for (const [id, prev] of origUnclear) {
    if (!currUnclear.has(id) && !currConfirmed.has(id)) {
      items.push({
        section: "Unclear",
        id,
        change: "removed",
        label: prev.topic,
        details: "Removed from unclear requirements.",
      });
    }
  }

  // Missing requirements
  const origMissing = new Map(original.missing_requirements.map((m) => [m.id, m]));
  const currMissing = new Map(current.missing_requirements.map((m) => [m.id, m]));
  for (const [id, curr] of currMissing) {
    const prev = origMissing.get(id);
    if (!prev) {
      items.push({
        section: "Missing",
        id,
        change: "added",
        label: curr.area,
        details: `Added missing item (${curr.priority} priority).`,
      });
    } else if (
      prev.area !== curr.area ||
      prev.description !== curr.description ||
      prev.impact !== curr.impact ||
      prev.priority !== curr.priority
    ) {
      items.push({
        section: "Missing",
        id,
        change: "modified",
        label: curr.area,
        details:
          prev.priority !== curr.priority
            ? `Priority changed from ${prev.priority} to ${curr.priority}.`
            : "Missing item details updated.",
      });
    }
  }
  for (const [id, prev] of origMissing) {
    if (!currMissing.has(id)) {
      items.push({
        section: "Missing",
        id,
        change: "removed",
        label: prev.area,
        details: "Removed from missing requirements.",
      });
    }
  }

  // Deliverables
  const origDel = new Map(original.deliverables.map((d) => [d.id, d]));
  const currDel = new Map(current.deliverables.map((d) => [d.id, d]));
  for (const [id, curr] of currDel) {
    const prev = origDel.get(id);
    if (!prev) {
      items.push({
        section: "Deliverables",
        id,
        change: "added",
        label: curr.title,
        details: "Added custom deliverable.",
      });
    } else if (
      prev.title !== curr.title ||
      prev.description !== curr.description ||
      prev.status !== curr.status ||
      prev.linked_requirement_ids.join(",") !== curr.linked_requirement_ids.join(",")
    ) {
      const notes: string[] = [];
      if (prev.status !== curr.status) {
        notes.push(`Status: ${prev.status} → ${curr.status}`);
      }
      if (prev.title !== curr.title || prev.description !== curr.description) {
        notes.push("Details edited");
      }
      if (prev.linked_requirement_ids.join(",") !== curr.linked_requirement_ids.join(",")) {
        notes.push("Requirement links updated");
      }
      items.push({
        section: "Deliverables",
        id,
        change: "modified",
        label: curr.title,
        details: notes.join(" · "),
      });
    }
  }
  for (const [id, prev] of origDel) {
    if (!currDel.has(id)) {
      items.push({
        section: "Deliverables",
        id,
        change: "removed",
        label: prev.title,
        details: "Removed deliverable.",
      });
    }
  }

  // Clarification questions
  const origQ = new Map(original.clarification_questions.map((q) => [q.id, q]));
  const currQ = new Map(current.clarification_questions.map((q) => [q.id, q]));
  for (const [id, curr] of currQ) {
    const prev = origQ.get(id);
    if (!prev) {
      items.push({
        section: "Questions",
        id,
        change: "added",
        label: curr.question,
        details: `Added question (${curr.priority} priority).`,
      });
    } else if (
      prev.question !== curr.question ||
      prev.priority !== curr.priority ||
      prev.why_it_matters !== curr.why_it_matters ||
      prev.answer !== curr.answer ||
      prev.related_gap_id !== curr.related_gap_id
    ) {
      const notes: string[] = [];
      if (prev.answer !== curr.answer) {
        notes.push(curr.answer.trim() ? "Client answer recorded" : "Answer cleared");
      }
      if (prev.question !== curr.question || prev.priority !== curr.priority) {
        notes.push("Question text or priority updated");
      }
      if (prev.related_gap_id !== curr.related_gap_id) {
        notes.push("Linked gap updated");
      }
      items.push({
        section: "Questions",
        id,
        change: "modified",
        label: curr.question.slice(0, 72) + (curr.question.length > 72 ? "…" : ""),
        details: notes.join(" · ") || "Updated.",
      });
    }
  }
  for (const [id, prev] of origQ) {
    if (!currQ.has(id)) {
      items.push({
        section: "Questions",
        id,
        change: "removed",
        label: prev.question.slice(0, 72) + (prev.question.length > 72 ? "…" : ""),
        details: "Removed question.",
      });
    }
  }

  return {
    hasChanges: items.length > 0,
    items,
    counts: {
      confirmedDelta:
        current.confirmed_requirements.length - original.confirmed_requirements.length,
      unclearDelta:
        current.unclear_requirements.length - original.unclear_requirements.length,
      missingDelta:
        current.missing_requirements.length - original.missing_requirements.length,
      deliverablesDelta:
        current.deliverables.length - original.deliverables.length,
      questionsDelta:
        current.clarification_questions.length - original.clarification_questions.length,
      answeredQuestions: current.clarification_questions.filter(
        (q) => q.answer.trim().length > 0,
      ).length,
      completedDeliverables: current.deliverables.filter(
        (d) => d.status === "completed",
      ).length,
      totalEdits: items.length,
    },
  };
}

export function generateNextId(prefix: string, existingIds: string[]): string {
  let max = 0;
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  for (const id of existingIds) {
    const match = re.exec(id);
    if (match) {
      const n = Number(match[1]);
      if (n > max) max = n;
    }
  }
  return `${prefix}-${max + 1}`;
}

export function formatQuestionsForSharing(
  briefTitle: string,
  questions: ClarificationQuestion[],
): string {
  const sorted = sortByPriority(questions);
  const lines = [
    `Subject: Clarification Questions — ${briefTitle}`,
    "",
    "Hi team,",
    "",
    "Thanks for sharing your project request. To finalize scope, timeline, and estimate, could you clarify the following items?",
    "",
  ];
  sorted.forEach((q, idx) => {
    lines.push(`${idx + 1}. [${q.priority.toUpperCase()}] ${q.question}`);
    lines.push(`   Why it matters: ${q.why_it_matters}`);
    if (q.answer.trim()) {
      lines.push(`   Current note/answer: ${q.answer.trim()}`);
    }
    lines.push("");
  });
  lines.push("Looking forward to your reply!");
  return lines.join("\n");
}

export function exportBriefToMarkdown(
  brief: ProjectBriefData,
  modelUsed: string,
  verification: VerificationSummary,
): string {
  const lines: string[] = [
    `# ${brief.title}`,
    "",
    `> Generated with **NEXORA – BriefReady** · Model: \`${modelUsed}\` · Evidence quotes verified: **${verification.verified_quotes}/${verification.total_quotes}**`,
    "",
    "## Executive Summary",
    brief.summary,
    "",
    `## Confirmed Requirements (${brief.confirmed_requirements.length})`,
  ];

  for (const req of brief.confirmed_requirements) {
    const status = req.manually_added
      ? "Manually added/promoted"
      : req.evidence.verified
        ? `Verified (${req.evidence.match_type}, chars ${req.evidence.start_index}-${req.evidence.end_index})`
        : "Unverified";
    lines.push(`- **${req.id} — ${req.title}** _(${req.category})_`);
    lines.push(`  - ${req.description}`);
    if (req.evidence.quote) {
      lines.push(`  - Evidence [${status}]: "${req.evidence.quote}"`);
    }
  }

  lines.push("", `## Unclear Requirements (${brief.unclear_requirements.length})`);
  for (const unc of brief.unclear_requirements) {
    lines.push(`- **${unc.id} — ${unc.topic}**: ${unc.reason}`);
    if (unc.evidence.quote) {
      lines.push(`  - Evidence (${unc.evidence.verified ? "verified" : "unverified"}): "${unc.evidence.quote}"`);
    }
  }

  lines.push("", `## Missing Information (${brief.missing_requirements.length})`);
  for (const miss of sortByPriority(brief.missing_requirements)) {
    lines.push(`- **${miss.id} [${miss.priority.toUpperCase()}] ${miss.area}**: ${miss.description}`);
    lines.push(`  - Impact: ${miss.impact}`);
  }

  lines.push("", `## Deliverables Checklist (${brief.deliverables.length})`);
  for (const del of brief.deliverables) {
    const box = del.status === "completed" ? "[x]" : "[ ]";
    const links =
      del.linked_requirement_ids.length > 0
        ? ` (Links: ${del.linked_requirement_ids.join(", ")})`
        : "";
    lines.push(`- ${box} **${del.id} — ${del.title}**${links}: ${del.description}`);
  }

  lines.push("", `## Client Clarification Questions (${brief.clarification_questions.length})`);
  for (const q of sortByPriority(brief.clarification_questions)) {
    lines.push(`- **${q.id} [${q.priority.toUpperCase()}]** ${q.question}`);
    lines.push(`  - Why it matters: ${q.why_it_matters}`);
    if (q.answer.trim()) {
      lines.push(`  - Answer: ${q.answer.trim()}`);
    }
  }

  return lines.join("\n");
}

export function getMissingAreaBadgeClass(priority: PriorityLevel): string {
  switch (priority) {
    case "high":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "medium":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "low":
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

export function formatShortTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function findGapLabel(
  brief: ProjectBriefData,
  gapId: string | null,
): string | null {
  if (!gapId) return null;
  const miss = brief.missing_requirements.find((m) => m.id === gapId);
  if (miss) return `${miss.id}: ${miss.area}`;
  const unc = brief.unclear_requirements.find((u) => u.id === gapId);
  if (unc) return `${unc.id}: ${unc.topic}`;
  const req = brief.confirmed_requirements.find((r) => r.id === gapId);
  if (req) return `${req.id}: ${req.title}`;
  return gapId;
}

export function getUnresolvedGapOptions(
  brief: ProjectBriefData,
): Array<{ id: string; label: string; kind: "missing" | "unclear" }> {
  const missOpts = sortByPriority<MissingRequirement>(brief.missing_requirements).map(
    (m) => ({ id: m.id, label: `${m.id} · ${m.area} (${m.priority})`, kind: "missing" as const }),
  );
  const uncOpts = brief.unclear_requirements.map((u) => ({
    id: u.id,
    label: `${u.id} · ${u.topic}`,
    kind: "unclear" as const,
  }));
  return [...missOpts, ...uncOpts];
}
