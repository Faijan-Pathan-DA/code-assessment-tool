export type IssueType = "syntax_error" | "bug" | "security" | "suggestion";

export type IssueSeverity = "critical" | "high" | "medium" | "low" | "info";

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

export interface AnalysisResponseData {
  status: "completed";
  language: string;
  quality_score: number;
  summary: string;
  issue_summary: IssueSummaryCounts;
  issues: AnalysisIssue[];
}
