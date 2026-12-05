export function QualityScore() {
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
        <span className="font-mono text-lg font-semibold text-ink-primary">
          --<span className="text-xs font-normal text-ink-muted">/100</span>
        </span>
      </div>

      {/* Empty progress indicator */}
      <div
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[2px] border border-border bg-surface-subtle"
        role="progressbar"
        aria-valuenow={0}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Code quality score pending"
      >
        <div className="h-full w-0 bg-accent" />
      </div>

      <p className="mt-2 text-xs text-ink-secondary">
        Run an analysis to evaluate your code.
      </p>
    </section>
  );
}

