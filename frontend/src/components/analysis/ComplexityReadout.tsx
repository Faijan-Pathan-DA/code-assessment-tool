import { InfoTooltip } from "../common/InfoTooltip";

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
      <div className="flex flex-wrap items-center gap-1.5">
        <h2
          id="complexity-heading"
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-primary"
        >
          // SPEED &amp; MEMORY
        </h2>
        <span className="font-mono text-[9px] text-text-muted">
          Complexity
        </span>
        <InfoTooltip
          label="Explain Speed and Memory"
          text="Estimates how fast your code runs (Speed / Time Complexity) and how much memory it uses (Memory / Space Complexity) as input grows. O(1) stays constant; O(n) grows with input size."
          align="left"
        />
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="min-w-0 border border-border-subtle bg-bg-base px-2.5 py-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-medium text-text-secondary">
              Speed
            </span>
            <span className="font-mono text-[9px] text-text-muted">Time</span>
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

        <div className="min-w-0 border border-border-subtle bg-bg-base px-2.5 py-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-medium text-text-secondary">
              Memory
            </span>
            <span className="font-mono text-[9px] text-text-muted">Space</span>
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
