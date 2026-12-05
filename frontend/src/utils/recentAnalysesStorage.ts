import type {
  AnalysisIssue,
  AnalysisMode,
  AnalysisResponseData,
  CategoryScores,
  ExplainLevel,
  IssueSeverity,
  IssueSummaryCounts,
  IssueType,
  SuggestedTestCase,
} from "../types/analysis.ts";
import {
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  type SupportedLanguageId,
} from "../types/editor.ts";

export const RECENT_ANALYSES_STORAGE_KEY = "codelens.recentAnalyses.v1";
export const MAX_RECENT_ANALYSES = 10;

export interface RecentAnalysisEntry {
  id: string;
  createdAt: string;
  language: SupportedLanguageId;
  fileName: string;
  code: string;
  analysis: AnalysisResponseData;
}

const VALID_ISSUE_TYPES: readonly IssueType[] = [
  "syntax_error",
  "bug",
  "security",
  "suggestion",
];

const VALID_SEVERITIES: readonly IssueSeverity[] = [
  "critical",
  "high",
  "medium",
  "low",
  "info",
];

const VALID_MODES: readonly AnalysisMode[] = [
  "quick_scan",
  "deep_audit",
  "security",
  "refactor",
];

const VALID_EXPLAIN_LEVELS: readonly ExplainLevel[] = [
  "beginner",
  "standard",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidLanguageId(value: unknown): value is SupportedLanguageId {
  return (
    typeof value === "string" &&
    SUPPORTED_LANGUAGES.some((lang) => lang.id === value)
  );
}

function isValidIssueType(value: unknown): value is IssueType {
  return (
    typeof value === "string" &&
    (VALID_ISSUE_TYPES as readonly string[]).includes(value)
  );
}

function isValidSeverity(value: unknown): value is IssueSeverity {
  return (
    typeof value === "string" &&
    (VALID_SEVERITIES as readonly string[]).includes(value)
  );
}

function isValidMode(value: unknown): value is AnalysisMode {
  return (
    typeof value === "string" &&
    (VALID_MODES as readonly string[]).includes(value)
  );
}

function isValidExplainLevel(value: unknown): value is ExplainLevel {
  return (
    typeof value === "string" &&
    (VALID_EXPLAIN_LEVELS as readonly string[]).includes(value)
  );
}

function sanitizeOptionalString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeStringList(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  const items: string[] = [];
  for (const item of value) {
    if (typeof item === "string" && item.trim()) {
      items.push(item.trim());
    }
  }
  return items.length > 0 ? items : null;
}

function sanitizeLineNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "number" && Number.isInteger(value) && value >= 1) {
    return value;
  }
  return null;
}

function sanitizeIssue(raw: unknown): AnalysisIssue | null {
  if (!isRecord(raw)) {
    return null;
  }
  if (
    typeof raw.id !== "string" ||
    !raw.id.trim() ||
    !isValidIssueType(raw.type) ||
    !isValidSeverity(raw.severity) ||
    typeof raw.title !== "string" ||
    typeof raw.explanation !== "string" ||
    typeof raw.suggestion !== "string"
  ) {
    return null;
  }

  const lineStart = sanitizeLineNumber(raw.line_start);
  const rawLineEnd = sanitizeLineNumber(raw.line_end);
  const lineEnd =
    lineStart !== null && rawLineEnd !== null && rawLineEnd >= lineStart
      ? rawLineEnd
      : lineStart;

  const correctedCode =
    typeof raw.corrected_code === "string" && raw.corrected_code.length > 0
      ? raw.corrected_code
      : null;

  const issue: AnalysisIssue = {
    id: raw.id,
    type: raw.type,
    severity: raw.severity,
    title: raw.title,
    line_start: lineStart,
    line_end: lineEnd,
    explanation: raw.explanation,
    suggestion: raw.suggestion,
    corrected_code: correctedCode,
  };

  const plainTitle = sanitizeOptionalString(raw.plain_title);
  if (plainTitle) issue.plain_title = plainTitle;
  const whatHappened = sanitizeOptionalString(raw.what_happened);
  if (whatHappened) issue.what_happened = whatHappened;
  const whyItMatters = sanitizeOptionalString(raw.why_it_matters);
  if (whyItMatters) issue.why_it_matters = whyItMatters;
  const howToFix = sanitizeOptionalString(raw.how_to_fix);
  if (howToFix) issue.how_to_fix = howToFix;
  const beginnerTip = sanitizeOptionalString(raw.beginner_tip);
  if (beginnerTip) issue.beginner_tip = beginnerTip;

  return issue;
}

function sanitizeIssueSummary(
  raw: unknown,
  issues: readonly AnalysisIssue[],
): IssueSummaryCounts {
  if (
    isRecord(raw) &&
    typeof raw.critical === "number" &&
    Number.isInteger(raw.critical) &&
    raw.critical >= 0 &&
    typeof raw.bugs === "number" &&
    Number.isInteger(raw.bugs) &&
    raw.bugs >= 0 &&
    typeof raw.security === "number" &&
    Number.isInteger(raw.security) &&
    raw.security >= 0 &&
    typeof raw.suggestions === "number" &&
    Number.isInteger(raw.suggestions) &&
    raw.suggestions >= 0
  ) {
    return {
      critical: raw.critical,
      bugs: raw.bugs,
      security: raw.security,
      suggestions: raw.suggestions,
    };
  }

  return {
    critical: issues.filter((i) => i.severity === "critical").length,
    bugs: issues.filter((i) => i.type === "bug").length,
    security: issues.filter((i) => i.type === "security").length,
    suggestions: issues.filter((i) => i.type === "suggestion").length,
  };
}

function clampScore(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

function sanitizeCategoryScores(raw: unknown): CategoryScores | null {
  if (!isRecord(raw)) {
    return null;
  }
  const correctness = clampScore(raw.correctness);
  const security = clampScore(raw.security);
  const performance = clampScore(raw.performance);
  const readability = clampScore(raw.readability);
  const maintainability = clampScore(raw.maintainability);

  if (
    correctness === null ||
    security === null ||
    performance === null ||
    readability === null ||
    maintainability === null
  ) {
    return null;
  }
  return { correctness, security, performance, readability, maintainability };
}

function sanitizeSuggestedTests(raw: unknown): SuggestedTestCase[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }
  const tests: SuggestedTestCase[] = [];
  for (const item of raw) {
    if (
      isRecord(item) &&
      typeof item.name === "string" &&
      item.name.trim() &&
      typeof item.description === "string" &&
      item.description.trim() &&
      typeof item.code === "string" &&
      item.code.trim()
    ) {
      tests.push({
        name: item.name,
        description: item.description,
        code: item.code,
      });
    }
  }
  return tests.length > 0 ? tests : null;
}

function sanitizeAnalysisResponse(raw: unknown): AnalysisResponseData | null {
  if (!isRecord(raw)) {
    return null;
  }
  if (
    raw.status !== "completed" ||
    typeof raw.language !== "string" ||
    typeof raw.quality_score !== "number" ||
    !Number.isFinite(raw.quality_score) ||
    typeof raw.summary !== "string" ||
    !Array.isArray(raw.issues)
  ) {
    return null;
  }

  const issues: AnalysisIssue[] = [];
  for (const item of raw.issues) {
    const cleanIssue = sanitizeIssue(item);
    if (cleanIssue) {
      issues.push(cleanIssue);
    }
  }

  const clampedScore = Math.max(
    0,
    Math.min(100, Math.round(raw.quality_score)),
  );

  const result: AnalysisResponseData = {
    status: "completed",
    language: raw.language,
    quality_score: clampedScore,
    summary: raw.summary,
    issue_summary: sanitizeIssueSummary(raw.issue_summary, issues),
    issues,
  };

  if (isValidMode(raw.analysis_mode)) {
    result.analysis_mode = raw.analysis_mode;
  }
  if (isValidExplainLevel(raw.explain_level)) {
    result.explain_level = raw.explain_level;
  }
  const fixFirst = sanitizeOptionalString(raw.fix_first);
  if (fixFirst) {
    result.fix_first = fixFirst;
  }
  const goodThings = sanitizeStringList(raw.good_things);
  if (goodThings) {
    result.good_things = goodThings;
  }
  const categoryScores = sanitizeCategoryScores(raw.category_scores);
  if (categoryScores) {
    result.category_scores = categoryScores;
  }
  if (typeof raw.time_complexity === "string" && raw.time_complexity.trim()) {
    result.time_complexity = raw.time_complexity.trim();
  }
  if (typeof raw.space_complexity === "string" && raw.space_complexity.trim()) {
    result.space_complexity = raw.space_complexity.trim();
  }
  if (typeof raw.improved_code === "string" && raw.improved_code.trim()) {
    result.improved_code = raw.improved_code;
  }
  const suggestedTests = sanitizeSuggestedTests(raw.suggested_tests);
  if (suggestedTests) {
    result.suggested_tests = suggestedTests;
  }

  return result;
}

export function sanitizeHistoryEntry(raw: unknown): RecentAnalysisEntry | null {
  if (!isRecord(raw)) {
    return null;
  }

  if (
    typeof raw.id !== "string" ||
    !raw.id.trim() ||
    typeof raw.createdAt !== "string" ||
    Number.isNaN(Date.parse(raw.createdAt)) ||
    !isValidLanguageId(raw.language) ||
    typeof raw.code !== "string" ||
    !raw.code.trim()
  ) {
    return null;
  }

  const analysis = sanitizeAnalysisResponse(raw.analysis);
  if (!analysis) {
    return null;
  }

  const fallbackName = getLanguageOption(raw.language).defaultFileName;
  const fileName =
    typeof raw.fileName === "string" && raw.fileName.trim()
      ? raw.fileName.trim()
      : fallbackName;

  return {
    id: raw.id,
    createdAt: raw.createdAt,
    language: raw.language,
    fileName,
    code: raw.code,
    analysis,
  };
}

function generateEntryId(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `analysis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function persistEntries(
  entries: readonly RecentAnalysisEntry[],
): RecentAnalysisEntry[] {
  const bounded = entries.slice(0, MAX_RECENT_ANALYSES);
  if (typeof window === "undefined") {
    return bounded;
  }

  for (let limit = bounded.length; limit >= 0; limit -= 1) {
    const slice = bounded.slice(0, limit);
    try {
      window.localStorage.setItem(
        RECENT_ANALYSES_STORAGE_KEY,
        JSON.stringify(slice),
      );
      return slice;
    } catch {
      // Trim oldest entries if QuotaExceededError occurs
    }
  }
  return bounded;
}

export function loadRecentAnalyses(): RecentAnalysisEntry[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(RECENT_ANALYSES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    const valid: RecentAnalysisEntry[] = [];
    for (const item of parsed) {
      const clean = sanitizeHistoryEntry(item);
      if (clean) {
        valid.push(clean);
      }
      if (valid.length >= MAX_RECENT_ANALYSES) {
        break;
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export function saveRecentAnalysis(input: {
  code: string;
  language: SupportedLanguageId;
  fileName: string;
  analysis: AnalysisResponseData;
}): RecentAnalysisEntry[] {
  if (!input.code.trim() || !isValidLanguageId(input.language)) {
    return loadRecentAnalyses();
  }

  const sanitizedAnalysis = sanitizeAnalysisResponse(input.analysis);
  if (!sanitizedAnalysis) {
    return loadRecentAnalyses();
  }

  const fallbackName = getLanguageOption(input.language).defaultFileName;
  const newEntry: RecentAnalysisEntry = {
    id: generateEntryId(),
    createdAt: new Date().toISOString(),
    language: input.language,
    fileName: input.fileName.trim() || fallbackName,
    code: input.code,
    analysis: sanitizedAnalysis,
  };

  const existing = loadRecentAnalyses();
  return persistEntries([newEntry, ...existing]);
}

export function deleteRecentAnalysis(id: string): RecentAnalysisEntry[] {
  const remaining = loadRecentAnalyses().filter((entry) => entry.id !== id);
  return persistEntries(remaining);
}

export function clearRecentAnalyses(): RecentAnalysisEntry[] {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(RECENT_ANALYSES_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return [];
}
