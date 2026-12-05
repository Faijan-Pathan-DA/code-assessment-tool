import { Activity, FlaskConical } from "lucide-react";
import { SAMPLE_SNIPPETS, type SampleSnippet } from "../../types/samples";
import type { RecentAnalysisEntry } from "../../utils/recentAnalysesStorage";

interface WorkspaceOverviewProps {
  history: readonly RecentAnalysisEntry[];
  onSelectSample: (sample: SampleSnippet) => void;
}

export function WorkspaceOverview({
  history,
  onSelectSample,
}: WorkspaceOverviewProps) {
  const totalRuns = history.length;
  const avgScore =
    totalRuns > 0
      ? Math.round(
          history.reduce((sum, item) => sum + item.analysis.quality_score, 0) /
            totalRuns,
        )
      : null;
  const bestScore =
    totalRuns > 0
      ? Math.max(...history.map((item) => item.analysis.quality_score))
      : null;
  const totalIssues =
    totalRuns > 0
      ? history.reduce((sum, item) => sum + item.analysis.issues.length, 0)
      : null;

  return (
    <section
      aria-label="Workspace telemetry and quick samples"
      className="flex flex-col gap-2 border border-border-subtle bg-bg-surface px-3 py-2 xl:flex-row xl:items-center xl:justify-between"
    >
      {/* Real Local History Metrics */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.12em]">
        <span className="inline-flex items-center gap-1.5 text-text-muted">
          <Activity className="h-3 w-3 text-accent" />
          <span>SESSION STATS</span>
        </span>

        <span>
          RUNS:{" "}
          <strong className="text-text-primary">{totalRuns}</strong>
        </span>

        <span>
          AVG:{" "}
          <strong className={avgScore !== null ? "text-accent" : "text-text-muted"}>
            {avgScore !== null ? `${avgScore}/100` : "—"}
          </strong>
        </span>

        <span>
          BEST:{" "}
          <strong className={bestScore !== null ? "text-text-primary" : "text-text-muted"}>
            {bestScore !== null ? `${bestScore}/100` : "—"}
          </strong>
        </span>

        <span>
          ISSUES:{" "}
          <strong className={totalIssues !== null ? "text-signal" : "text-text-muted"}>
            {totalIssues !== null ? totalIssues : "—"}
          </strong>
        </span>
      </div>

      {/* Quick-Start Sample Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 xl:pb-0">
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-text-muted">
          <FlaskConical className="h-3 w-3 text-accent" />
          <span>QUICK LAB:</span>
        </span>
        {SAMPLE_SNIPPETS.slice(0, 4).map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => onSelectSample(sample)}
            title={`${sample.description} (${sample.tags.join(", ")})`}
            className="shrink-0 cursor-pointer rounded-[2px] border border-border-subtle bg-bg-base px-2 py-0.5 font-mono text-[10px] text-text-secondary transition-colors hover:border-accent-tone hover:text-accent"
          >
            {sample.name}
          </button>
        ))}
      </div>
    </section>
  );
}
