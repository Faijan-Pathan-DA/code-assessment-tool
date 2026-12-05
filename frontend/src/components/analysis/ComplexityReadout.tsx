interface ComplexityReadoutProps {
  timeComplexity: string | null | undefined;
  spaceComplexity: string | null | undefined;
}

export function ComplexityReadout({
  timeComplexity,
  spaceComplexity,
}: ComplexityReadoutProps) {
  return (
    <section
      aria-labelledby="complexity-heading"
      className="border border-border-subtle bg-bg-surface p-3"
    >
      <h2
        id="complexity-heading"
        className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-secondary"
      >
        // COMPLEXITY READOUT
      </h2>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="border border-border-subtle bg-bg-base px-2.5 py-2">
          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-muted">
            TIME
          </div>
          <div
            className={`mt-1 truncate font-mono text-xs font-medium ${
              timeComplexity ? "text-accent" : "text-text-muted"
            }`}
            title={timeComplexity ?? "Not evaluated"}
          >
            {timeComplexity ?? "Not evaluated"}
          </div>
        </div>

        <div className="border border-border-subtle bg-bg-base px-2.5 py-2">
          <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-muted">
            SPACE
          </div>
          <div
            className={`mt-1 truncate font-mono text-xs font-medium ${
              spaceComplexity ? "text-text-primary" : "text-text-muted"
            }`}
            title={spaceComplexity ?? "Not evaluated"}
          >
            {spaceComplexity ?? "Not evaluated"}
          </div>
        </div>
      </div>
    </section>
  );
}
