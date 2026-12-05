import { AlertTriangle, Bug, Lightbulb, ShieldAlert } from "lucide-react";
import type { IssueSummaryCounts } from "../../types/analysis";

interface IssueSummaryProps {
  counts: IssueSummaryCounts | null;
}

interface IssueCategoryConfig {
  key: keyof IssueSummaryCounts;
  label: string;
  accentClass: string;
  icon: typeof Bug;
}

const CATEGORIES: readonly IssueCategoryConfig[] = [
  {
    key: "critical",
    label: "CRITICAL",
    accentClass: "text-sev-critical",
    icon: AlertTriangle,
  },
  {
    key: "bugs",
    label: "BUGS",
    accentClass: "text-sev-medium",
    icon: Bug,
  },
  {
    key: "security",
    label: "SECURITY",
    accentClass: "text-signal",
    icon: ShieldAlert,
  },
  {
    key: "suggestions",
    label: "SUGGEST",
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
      <h2
        id="issue-summary-heading"
        className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-secondary"
      >
        // SIGNAL COUNTERS
      </h2>

      <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const count = counts ? counts[cat.key] : null;
          return (
            <div
              key={cat.key}
              className="flex items-center justify-between border border-border-subtle bg-bg-base px-2 py-1.5"
            >
              <span className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.08em] text-text-secondary">
                <Icon className={`h-3 w-3 shrink-0 ${cat.accentClass}`} />
                <span>{cat.label}</span>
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
