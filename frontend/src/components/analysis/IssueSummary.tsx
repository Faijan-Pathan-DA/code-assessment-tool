import type { IssueSummaryCounts } from "../../types/analysis";

interface IssueSummaryProps {
  counts: IssueSummaryCounts | null;
}

interface IssueCategoryConfig {
  key: keyof IssueSummaryCounts;
  label: string;
  dotClass: string;
}

const CATEGORIES: readonly IssueCategoryConfig[] = [
  { key: "critical", label: "Critical Issues", dotClass: "bg-semantic-error" },
  { key: "bugs", label: "Bugs", dotClass: "bg-semantic-warning" },
  { key: "security", label: "Security", dotClass: "bg-accent" },
  { key: "suggestions", label: "Suggestions", dotClass: "bg-semantic-success" },
];

export function IssueSummary({ counts }: IssueSummaryProps) {
  return (
    <section
      aria-labelledby="issue-summary-heading"
      className="rounded-[4px] border border-border bg-surface p-3.5"
    >
      <h2
        id="issue-summary-heading"
        className="text-xs font-semibold uppercase tracking-wide text-ink-secondary"
      >
        Issue Summary
      </h2>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        {CATEGORIES.map((category) => {
          const count = counts ? counts[category.key] : null;
          return (
            <div
              key={category.label}
              className="flex items-center justify-between rounded-[4px] border border-border bg-bg-main px-2.5 py-2"
            >
              <span className="flex items-center gap-2 text-xs text-ink-secondary min-w-0">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${category.dotClass}`}
                  aria-hidden="true"
                />
                <span className="truncate">{category.label}</span>
              </span>
              <span
                className={`font-mono text-xs font-medium ${
                  count !== null ? "text-ink-primary" : "text-ink-muted"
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
