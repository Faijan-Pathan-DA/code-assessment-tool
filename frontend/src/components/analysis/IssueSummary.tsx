import { AlertTriangle, Bug, Lightbulb, ShieldAlert } from "lucide-react";
import type { IssueSummaryCounts } from "../../types/analysis";
import { InfoTooltip } from "../common/InfoTooltip";

interface IssueSummaryProps {
  counts: IssueSummaryCounts | null;
}

interface IssueCategoryConfig {
  key: keyof IssueSummaryCounts;
  label: string;
  techLabel: string;
  accentClass: string;
  icon: typeof Bug;
}

const CATEGORIES: readonly IssueCategoryConfig[] = [
  {
    key: "critical",
    label: "Urgent",
    techLabel: "Critical",
    accentClass: "text-sev-critical",
    icon: AlertTriangle,
  },
  {
    key: "bugs",
    label: "Bugs",
    techLabel: "Logic",
    accentClass: "text-sev-medium",
    icon: Bug,
  },
  {
    key: "security",
    label: "Safety",
    techLabel: "Security",
    accentClass: "text-signal",
    icon: ShieldAlert,
  },
  {
    key: "suggestions",
    label: "Tips",
    techLabel: "Suggest",
    accentClass: "text-accent",
    icon: Lightbulb,
  },
];

export function IssueSummary({ counts }: IssueSummaryProps) {
  return (
    <section
      aria-labelledby="issue-summary-heading"
      className="border border-border-subtle bg-bg-surface p-3"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <h2
          id="issue-summary-heading"
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-primary"
        >
          // PROBLEM COUNT
        </h2>
        <span className="font-mono text-[9px] text-text-muted">
          Signal Counters
        </span>
        <InfoTooltip
          label="Explain Problem Count"
          text="Quick count of findings: Urgent (Critical) needs immediate attention, Bugs are code errors, Safety (Security) are attack or data risks, and Tips (Suggestions) improve clarity."
          align="left"
        />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count = counts ? counts[cat.key] : null;
          return (
            <div
              key={cat.key}
              className="flex items-center justify-between gap-1 border border-border-subtle bg-bg-base px-2 py-1.5"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Icon className={`h-3 w-3 shrink-0 ${cat.accentClass}`} />
                <span className="text-[11px] font-medium text-text-primary">
                  {cat.label}
                </span>
                <span className="truncate font-mono text-[9px] text-text-muted">
                  {cat.techLabel}
                </span>
              </span>
              <span
                className={`font-mono text-xs font-bold ${
                  count !== null && count > 0 ? cat.accentClass : "text-text-muted"
                }`}
              >
                {count !== null ? count : "—"}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
