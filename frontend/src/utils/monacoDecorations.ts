import type * as monacoEditor from "monaco-editor";
import type { AnalysisIssue, IssueSeverity } from "../types/analysis";

type HighlightTier = "error" | "warning" | "info";

const SEVERITY_PRIORITY: Record<IssueSeverity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

const TIER_STYLES: Record<
  HighlightTier,
  { lineClass: string; gutterClass: string; rulerColor: string }
> = {
  error: {
    lineClass: "codelens-line-error",
    gutterClass: "codelens-gutter-error",
    rulerColor: "#D94B4B",
  },
  warning: {
    lineClass: "codelens-line-warning",
    gutterClass: "codelens-gutter-warning",
    rulerColor: "#D49A36",
  },
  info: {
    lineClass: "codelens-line-info",
    gutterClass: "codelens-gutter-info",
    rulerColor: "#A3A19B",
  },
};

export function severityToTier(severity: IssueSeverity): HighlightTier {
  if (severity === "critical" || severity === "high") {
    return "error";
  }
  if (severity === "medium") {
    return "warning";
  }
  return "info";
}

export function resolveSafeLineRange(
  lineStart: number | null,
  lineEnd: number | null,
  maxLineCount: number,
): { start: number; end: number } | null {
  if (maxLineCount < 1 || lineStart === null || !Number.isInteger(lineStart)) {
    return null;
  }
  if (lineStart < 1 || lineStart > maxLineCount) {
    return null;
  }

  if (lineEnd === null) {
    return { start: lineStart, end: lineStart };
  }
  if (!Number.isInteger(lineEnd) || lineEnd < lineStart) {
    return null;
  }

  return {
    start: lineStart,
    end: Math.min(lineEnd, maxLineCount),
  };
}

export function buildMonacoDecorations(
  issues: readonly AnalysisIssue[],
  selectedIssueId: string | null,
  maxLineCount: number,
  overviewRulerLaneCenter: number,
  trackedStickinessNeverGrows: number,
): monacoEditor.editor.IModelDeltaDecoration[] {
  if (maxLineCount < 1 || issues.length === 0) {
    return [];
  }

  // Track highest-severity finding per line so overlapping findings on the same line
  // never stack translucent backgrounds and always show the strongest severity color.
  const lineHighestSeverity = new Map<number, IssueSeverity>();

  for (const issue of issues) {
    const range = resolveSafeLineRange(
      issue.line_start,
      issue.line_end,
      maxLineCount,
    );
    if (!range) {
      continue;
    }

    for (let line = range.start; line <= range.end; line += 1) {
      const existing = lineHighestSeverity.get(line);
      if (
        !existing ||
        SEVERITY_PRIORITY[issue.severity] > SEVERITY_PRIORITY[existing]
      ) {
        lineHighestSeverity.set(line, issue.severity);
      }
    }
  }

  const decorations: monacoEditor.editor.IModelDeltaDecoration[] = [];

  for (const [line, severity] of lineHighestSeverity.entries()) {
    const tier = severityToTier(severity);
    const styles = TIER_STYLES[tier];

    decorations.push({
      range: {
        startLineNumber: line,
        startColumn: 1,
        endLineNumber: line,
        endColumn: 1,
      },
      options: {
        isWholeLine: true,
        className: styles.lineClass,
        linesDecorationsClassName: styles.gutterClass,
        stickiness: trackedStickinessNeverGrows,
        overviewRuler: {
          color: styles.rulerColor,
          position: overviewRulerLaneCenter,
        },
      },
    });
  }

  if (selectedIssueId) {
    const selected = issues.find((item) => item.id === selectedIssueId);
    if (selected) {
      const selectedRange = resolveSafeLineRange(
        selected.line_start,
        selected.line_end,
        maxLineCount,
      );
      if (selectedRange) {
        decorations.push({
          range: {
            startLineNumber: selectedRange.start,
            startColumn: 1,
            endLineNumber: selectedRange.end,
            endColumn: 1,
          },
          options: {
            isWholeLine: true,
            className: "codelens-line-active",
            linesDecorationsClassName: "codelens-gutter-active",
            stickiness: trackedStickinessNeverGrows,
          },
        });
      }
    }
  }

  return decorations;
}
