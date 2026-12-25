export type RequirementCategory =
  | "functional"
  | "non_functional"
  | "design"
  | "technical"
  | "content"
  | "timeline"
  | "budget"
  | "integration"
  | "compliance"
  | "other";

export type PriorityLevel = "high" | "medium" | "low";

export type DeliverableStatus = "pending" | "in_progress" | "completed";

export type MatchType =
  | "exact"
  | "case_insensitive"
  | "whitespace_normalized"
  | "unverified";

export interface EvidenceQuote {
  quote: string;
  verified: boolean;
  match_type: MatchType;
  matched_text: string | null;
  start_index: number | null;
  end_index: number | null;
}

export interface ConfirmedRequirement {
  id: string;
  title: string;
  description: string;
  category: RequirementCategory;
  evidence: EvidenceQuote;
  /** True only if added or manually promoted in the editor UI (not AI-verified). */
  manually_added?: boolean;
}

export interface UnclearRequirement {
  id: string;
  topic: string;
  reason: string;
  evidence: EvidenceQuote;
  manually_added?: boolean;
}

export interface MissingRequirement {
  id: string;
  area: string;
  description: string;
  impact: string;
  priority: PriorityLevel;
}

export interface Deliverable {
  id: string;
  title: string;
  description: string;
  status: DeliverableStatus;
  linked_requirement_ids: string[];
  is_custom: boolean;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  priority: PriorityLevel;
  related_gap_id: string | null;
  why_it_matters: string;
  answer: string;
}

export interface VerificationSummary {
  total_quotes: number;
  verified_quotes: number;
  unverified_quotes: number;
  demoted_to_unclear: number;
}

export interface ProjectBriefData {
  title: string;
  summary: string;
  confirmed_requirements: ConfirmedRequirement[];
  unclear_requirements: UnclearRequirement[];
  missing_requirements: MissingRequirement[];
  deliverables: Deliverable[];
  clarification_questions: ClarificationQuestion[];
}

export interface GenerateBriefRequest {
  raw_request: string;
  project_hint?: string | null;
}

export interface GenerateBriefResponse {
  raw_request: string;
  brief: ProjectBriefData;
  verification_summary: VerificationSummary;
  model_used: string;
  generated_at: string;
}

export interface SessionBriefRecord {
  session_id: string;
  project_hint: string | null;
  raw_request: string;
  /** Immutable original response from POST /api/briefs/generate for scope comparison. */
  original_brief: ProjectBriefData;
  /** Editable working copy. */
  current_brief: ProjectBriefData;
  verification_summary: VerificationSummary;
  model_used: string;
  generated_at: string;
  last_edited_at: string;
}

export interface ActiveHighlight {
  id: string;
  label: string;
  section: "confirmed" | "unclear";
  start_index: number;
  end_index: number;
  verified: boolean;
}

export const REQUIREMENT_CATEGORIES: RequirementCategory[] = [
  "functional",
  "non_functional",
  "design",
  "technical",
  "content",
  "timeline",
  "budget",
  "integration",
  "compliance",
  "other",
];

export const PRIORITY_LEVELS: PriorityLevel[] = ["high", "medium", "low"];

export const DELIVERABLE_STATUSES: DeliverableStatus[] = [
  "pending",
  "in_progress",
  "completed",
];
