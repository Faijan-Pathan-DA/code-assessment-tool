import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy } from "lucide-react";
import type {
  AnalysisIssue,
  ExplainLevel,
  IssueSeverity,
  IssueType,
} from "../../types/analysis";
import type { AnimationLevel } from "../../utils/settingsStorage";

interface FindingCardProps {
  issue: AnalysisIssue;
  index: number;
  isSelected: boolean;
  explainLevel: ExplainLevel;
  motionMode: AnimationLevel;
  onSelect: (issue: AnalysisIssue) => void;
}

const TYPE_LABELS: Record<IssueType, { beginner: string; tech: string }> = {
  syntax_error: { beginner: "Syntax", tech: "SYNTAX" },
  bug: { beginner: "Bug", tech: "BUG" },
  security: { beginner: "Safety", tech: "SECURITY" },
  suggestion: { beginner: "Tip", tech: "SUGGESTION" },
};

const SEVERITY_CONFIG: Record<
  IssueSeverity,
  { badgeClass: string; symbol: string; plainLabel: string }
> = {
  critical: {
    badgeClass: "border-sev-critical/50 bg-sev-critical/15 text-sev-critical",
    symbol: "!!",
    plainLabel: "FIX NOW",
  },
  high: {
    badgeClass: "border-sev-high/50 bg-sev-high/15 text-sev-high",
    symbol: "!",
    plainLabel: "IMPORTANT",
  },
  medium: {
    badgeClass: "border-sev-medium/50 bg-sev-medium/15 text-sev-medium",
    symbol: "~",
    plainLabel: "SHOULD FIX",
  },
  low: {
    badgeClass: "border-sev-low/45 bg-accent-soft text-sev-low",
    symbol: "-",
    plainLabel: "NICE TO FIX",
  },
  info: {
    badgeClass: "border-border-strong bg-bg-elevated text-text-secondary",
    symbol: "i",
    plainLabel: "TIP",
  },
};

function formatLineLabel(
  lineStart: number | null,
  lineEnd: number | null,
): string {
  if (lineStart === null || lineStart < 1) {
    return "GENERAL";
  }
  if (lineEnd === null || lineEnd <= lineStart) {
    return `L${lineStart}`;
  }
  return `L${lineStart}–${lineEnd}`;
}

export function FindingCard({
  issue,
  index,
  isSelected,
  explainLevel,
  motionMode,
  onSelect,
}: FindingCardProps) {
  const [copied, setCopied] = useState(false);
  const canNavigate =
    issue.line_start !== null &&
    Number.isInteger(issue.line_start) &&
    issue.line_start >= 1;

  const sev = SEVERITY_CONFIG[issue.severity];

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

  const isBeginner = explainLevel === "beginner";
  const displayTitle =
    isBeginner && issue.plain_title ? issue.plain_title : issue.title;
  const whatText = issue.what_happened ?? issue.explanation;
  const whyText = issue.why_it_matters ?? null;
  const howText = issue.how_to_fix ?? issue.suggestion;
  const tipText = issue.beginner_tip ?? null;

  const body = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <motion.span
            initial={
              motionMode === "full" ? { scale: 1.15, opacity: 0.5 } : false
            }
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: motionMode === "full" ? 0.32 : 0,
              delay: motionMode === "full" ? Math.min(index * 0.04, 0.3) : 0,
            }}
            className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${sev.badgeClass}`}
          >
            [{sev.symbol}] {isBeginner ? sev.plainLabel : issue.severity}
          </motion.span>
          {isBeginner && (
            <span className="font-mono text-[9px] uppercase text-text-muted">
              {issue.severity}
            </span>
          )}
          <span className="rounded-[2px] border border-border-subtle bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
            {isBeginner ? TYPE_LABELS[issue.type].beginner : TYPE_LABELS[issue.type].tech}
            {isBeginner &&
              TYPE_LABELS[issue.type].beginner.toUpperCase() !==
                TYPE_LABELS[issue.type].tech && (
                <span className="ml-1 text-[9px] text-text-muted">
                  ({TYPE_LABELS[issue.type].tech})
                </span>
              )}
          </span>
        </div>

        <span
          className={`font-mono text-[11px] font-medium ${
            isSelected && canNavigate ? "text-accent" : "text-text-secondary"
          }`}
        >
          {formatLineLabel(issue.line_start, issue.line_end)}
        </span>
      </div>

      <h3 className="mt-2 text-xs font-semibold leading-snug text-text-primary">
        {displayTitle}
      </h3>

      {isBeginner && issue.plain_title && issue.plain_title !== issue.title && (
        <div className="mt-0.5 font-mono text-[10px] text-text-muted">
          {issue.title}
        </div>
      )}

      {isBeginner ? (
        <div className="mt-2 space-y-2 border-t border-border-subtle pt-2">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
              WHAT
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
              {whatText}
            </p>
          </div>

          {whyText && (
            <div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-signal">
                WHY IT MATTERS
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                {whyText}
              </p>
            </div>
          )}

          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">
              HOW TO FIX
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
              {howText}
            </p>
          </div>

          {tipText && (
            <div className="rounded-[2px] border border-border-subtle bg-bg-surface px-2 py-1.5">
              <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                TIP
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-text-secondary">
                {tipText}
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
            {issue.explanation}
          </p>

          <div className="mt-2 border-t border-border-subtle pt-2">
            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-muted">
              RECOMMENDATION
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
              {issue.suggestion}
            </p>
          </div>
        </>
      )}
    </>
  );

  return (
    <motion.article
      initial={motionMode === "full" ? { opacity: 0, y: 6 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: motionMode === "full" ? 0.2 : motionMode === "reduced" ? 0.08 : 0,
        delay: motionMode === "full" ? Math.min(index * 0.045, 0.35) : 0,
      }}
      className={`rounded-[2px] border p-3 transition-colors ${
        isSelected
          ? "border-accent bg-bg-elevated"
          : canNavigate
            ? "border-border-subtle bg-bg-base hover:border-border-strong"
            : "border-border-subtle bg-bg-base"
      }`}
    >
      {canNavigate ? (
        <button
          type="button"
          onClick={() => onSelect(issue)}
          aria-pressed={isSelected}
          title={`Focus editor on ${formatLineLabel(issue.line_start, issue.line_end)}`}
          className="block w-full cursor-pointer text-left"
        >
          {body}
        </button>
      ) : (
        <div>{body}</div>
      )}

      {issue.corrected_code && (
        <div className="mt-2.5 overflow-hidden rounded-[2px] border border-border-subtle bg-bg-surface">
          <div className="flex items-center justify-between border-b border-border-subtle bg-bg-elevated px-2.5 py-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-text-muted">
              PATCH SNIPPET
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium text-text-secondary transition-colors hover:bg-bg-base hover:text-accent"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-accent" />
                  <span className="text-accent">COPIED</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>COPY</span>
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto p-2.5 font-mono text-[11px] leading-relaxed text-text-primary">
            <code>{issue.corrected_code}</code>
          </pre>
        </div>
      )}
    </motion.article>
  );
}
