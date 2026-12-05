export type IssueType = "syntax_error" | "bug" | "security" | "suggestion";

export type IssueSeverity = "critical" | "high" | "medium" | "low" | "info";

export type AnalysisMode = "quick_scan" | "deep_audit" | "security" | "refactor";

export interface AnalysisModeOption {
  id: AnalysisMode;
  label: string;
  shortLabel: string;
  description: string;
}

export const ANALYSIS_MODES: readonly AnalysisModeOption[] = [
  {
    id: "quick_scan",
    label: "QUICK SCAN",
    shortLabel: "QUICK",
    description: "Fast pass prioritizing blocking syntax errors and high-impact bugs.",
  },
  {
    id: "deep_audit",
    label: "DEEP AUDIT",
    shortLabel: "DEEP",
    description: "Full assessment across bugs, security, complexity, improved code, and tests.",
  },
  {
    id: "security",
    label: "SECURITY",
    shortLabel: "SEC",
    description: "Focused audit on injection, secrets, unsafe I/O, and memory risks.",
  },
  {
    id: "refactor",
    label: "REFACTOR",
    shortLabel: "REFAC",
    description: "Prioritizes readability, maintainability, naming, and clean rewrites.",
  },
] as const;

export interface AnalysisIssue {
  id: string;
  type: IssueType;
  severity: IssueSeverity;
  title: string;
  line_start: number | null;
  line_end: number | null;
  explanation: string;
  suggestion: string;
  corrected_code: string | null;
}

export interface IssueSummaryCounts {
  critical: number;
  bugs: number;
  security: number;
  suggestions: number;
}

export interface CategoryScores {
  correctness: number;
  security: number;
  performance: number;
  readability: number;
  maintainability: number;
}

export interface SuggestedTestCase {
  name: string;
  description: string;
  code: string;
}

export interface AnalysisResponseData {
  status: "completed";
  language: string;
  analysis_mode?: AnalysisMode | null;
  quality_score: number;
  summary: string;
  issue_summary: IssueSummaryCounts;
  issues: AnalysisIssue[];
  category_scores?: CategoryScores | null;
  time_complexity?: string | null;
  space_complexity?: string | null;
  improved_code?: string | null;
  suggested_tests?: SuggestedTestCase[] | null;
}
