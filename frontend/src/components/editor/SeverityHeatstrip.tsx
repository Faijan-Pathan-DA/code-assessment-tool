import type { AnalysisIssue, IssueSeverity } from "../../types/analysis";
import { resolveSafeLineRange } from "../../utils/monacoDecorations";

interface SeverityHeatstripProps {
  totalLines: number;
  issues: readonly AnalysisIssue[];
  selectedIssueId: string | null;
  onJumpToIssue: (issue: AnalysisIssue) => void;
}

const SEVERITY_TICK_COLOR: Record<IssueSeverity, string> = {
  critical: "bg-sev-critical",
  high: "bg-sev-high",
  medium: "bg-sev-medium",
  low: "bg-sev-low",
  info: "bg-sev-info",
};

export function SeverityHeatstrip({
  totalLines,
  issues,
  selectedIssueId,
  onJumpToIssue,
}: SeverityHeatstripProps) {
  const safeTotal = Math.max(1, totalLines);

  const lineIssues = issues.filter(
    (issue) =>
      resolveSafeLineRange(issue.line_start, issue.line_end, safeTotal) !== null,
  );

  return (
    <div
      aria-label="Severity heatstrip"
      title={
        lineIssues.length > 0
          ? `${lineIssues.length} line-linked finding(s) — click a marker to jump`
          : "Severity heatstrip"
      }
      className="relative w-3.5 shrink-0 border-l border-border-subtle bg-bg-surface"
    >
      {lineIssues.map((issue) => {
        const range = resolveSafeLineRange(
          issue.line_start,
          issue.line_end,
          safeTotal,
        );
        if (!range) {
          return null;
        }
        const topPct = ((range.start - 1) / safeTotal) * 100;
        const spanLines = Math.max(1, range.end - range.start + 1);
        const heightPct = Math.max(2.2, (spanLines / safeTotal) * 100);
        const isSelected = selectedIssueId === issue.id;

        return (
          <button
            key={issue.id}
            type="button"
            onClick={() => onJumpToIssue(issue)}
            aria-label={`Jump to line ${range.start}: ${issue.title} (${issue.severity})`}
            title={`Line ${range.start}${range.end > range.start ? `–${range.end}` : ""} // ${issue.severity.toUpperCase()}: ${issue.title}`}
            style={{
              top: `${Math.min(97, topPct)}%`,
              height: `${Math.min(100 - Math.min(97, topPct), heightPct)}%`,
            }}
            className={`absolute inset-x-0.5 cursor-pointer transition-opacity ${
              SEVERITY_TICK_COLOR[issue.severity]
            } ${isSelected ? "ring-1 ring-text-primary opacity-100" : "opacity-80 hover:opacity-100"}`}
          />
        );
      })}
    </div>
  );
}
