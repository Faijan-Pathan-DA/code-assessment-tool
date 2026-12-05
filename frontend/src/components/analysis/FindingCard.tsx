import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type {
  AnalysisIssue,
  IssueSeverity,
  IssueType,
} from "../../types/analysis";

interface FindingCardProps {
  issue: AnalysisIssue;
}

const TYPE_LABELS: Record<IssueType, string> = {
  syntax_error: "Syntax Error",
  bug: "Bug",
  security: "Security",
  suggestion: "Suggestion",
};

const SEVERITY_STYLES: Record<IssueSeverity, string> = {
  critical: "border-semantic-error/40 bg-[#FDF3F3] text-semantic-error",
  high: "border-accent/40 bg-[#FBF4EE] text-accent-hover",
  medium: "border-semantic-warning/45 bg-[#FDF8EC] text-[#9E6B1E]",
  low: "border-semantic-success/40 bg-[#EEF7F2] text-semantic-success",
  info: "border-border bg-surface-subtle text-ink-secondary",
};

function formatLineLabel(
  lineStart: number | null,
  lineEnd: number | null,
): string {
  if (lineStart === null && lineEnd === null) {
    return "General";
  }
  if (lineStart !== null && (lineEnd === null || lineEnd === lineStart)) {
    return `Line ${lineStart}`;
  }
  if (lineStart !== null && lineEnd !== null) {
    return `Lines ${lineStart}–${lineEnd}`;
  }
  return "General";
}

export function FindingCard({ issue }: FindingCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    if (!issue.corrected_code) {
      return;
    }
    try {
      await navigator.clipboard.writeText(issue.corrected_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="rounded-[4px] border border-border bg-bg-main p-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${SEVERITY_STYLES[issue.severity]}`}
          >
            {issue.severity}
          </span>
          <span className="rounded-[3px] border border-border bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
            {TYPE_LABELS[issue.type]}
          </span>
        </div>

        <span className="font-mono text-[11px] font-medium text-ink-secondary">
          {formatLineLabel(issue.line_start, issue.line_end)}
        </span>
      </div>

      <h3 className="mt-2 text-xs font-semibold text-ink-primary leading-snug">
        {issue.title}
      </h3>

      <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
        {issue.explanation}
      </p>

      <div className="mt-2 border-t border-border pt-2">
        <div className="text-[11px] font-medium text-ink-primary">
          Suggested improvement
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
          {issue.suggestion}
        </p>
      </div>

      {issue.corrected_code && (
        <div className="mt-2.5 overflow-hidden rounded-[4px] border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border bg-surface-subtle/70 px-2.5 py-1">
            <span className="text-[10px] font-medium uppercase tracking-wide text-ink-secondary">
              Suggested Snippet
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[3px] px-1.5 py-0.5 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink-primary"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-semantic-success" />
                  <span className="text-semantic-success">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto p-2.5 font-mono text-[11px] leading-relaxed text-ink-primary">
            <code>{issue.corrected_code}</code>
          </pre>
        </div>
      )}
    </article>
  );
}
