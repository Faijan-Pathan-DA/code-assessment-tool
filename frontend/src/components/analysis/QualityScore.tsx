interface QualityScoreProps {
  score: number | null;
  summary: string | null;
}

function getScoreBarClass(score: number): string {
  if (score >= 80) {
    return "bg-semantic-success";
  }
  if (score >= 50) {
    return "bg-semantic-warning";
  }
  return "bg-semantic-error";
}

function getScoreTextClass(score: number): string {
  if (score >= 80) {
    return "text-semantic-success";
  }
  if (score >= 50) {
    return "text-semantic-warning";
  }
  return "text-semantic-error";
}

export function QualityScore({ score, summary }: QualityScoreProps) {
  const hasScore = score !== null;
  const clampedScore = hasScore ? Math.max(0, Math.min(100, score)) : 0;

  return (
    <section
      aria-labelledby="quality-heading"
      className="rounded-[4px] border border-border bg-surface p-3.5"
    >
      <div className="flex items-baseline justify-between">
        <h2
          id="quality-heading"
          className="text-xs font-semibold uppercase tracking-wide text-ink-secondary"
        >
          Code Quality
        </h2>
        <span
          className={`font-mono text-lg font-semibold ${
            hasScore ? getScoreTextClass(clampedScore) : "text-ink-primary"
          }`}
        >
          {hasScore ? clampedScore : "--"}
          <span className="text-xs font-normal text-ink-muted">/100</span>
        </span>
      </div>

      <div
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[2px] border border-border bg-surface-subtle"
        role="progressbar"
        aria-valuenow={clampedScore}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={
          hasScore
            ? `Code quality estimate: ${clampedScore} out of 100`
            : "Code quality score pending"
        }
      >
        <div
          className={`h-full transition-all duration-300 ${
            hasScore ? getScoreBarClass(clampedScore) : "bg-accent"
          }`}
          style={{ width: `${clampedScore}%` }}
        />
      </div>

      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
        {summary ?? "Run an analysis to evaluate your code."}
      </p>
    </section>
  );
}
