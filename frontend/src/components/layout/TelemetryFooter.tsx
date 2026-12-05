import type { HealthStatus } from "../../services/api";

interface TelemetryFooterProps {
  healthStatus: HealthStatus;
  modelName: string | null;
  lastLatencyMs: number | null;
  appState: "READY" | "SCANNING" | "COMPLETE" | "ERROR";
}

export function TelemetryFooter({
  healthStatus,
  modelName,
  lastLatencyMs,
  appState,
}: TelemetryFooterProps) {
  const ledClass =
    healthStatus === "online"
      ? "bg-accent"
      : healthStatus === "waking"
        ? "bg-sev-medium"
        : "bg-signal";

  const statusTextClass =
    healthStatus === "online"
      ? "text-accent"
      : healthStatus === "waking"
        ? "text-sev-medium"
        : "text-signal";

  const stateColorClass =
    appState === "SCANNING"
      ? "text-sev-medium"
      : appState === "ERROR"
        ? "text-signal"
        : appState === "COMPLETE"
          ? "text-accent"
          : "text-text-primary";

  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border-subtle bg-bg-surface px-3.5 py-1.5 font-mono text-[10px] tracking-[0.12em] text-text-secondary lg:px-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <span className={`inline-block h-1.5 w-1.5 ${ledClass}`} aria-hidden="true" />
          <span>
            SERVER:{" "}
            <strong className={statusTextClass}>
              {healthStatus.toUpperCase()}
            </strong>
          </span>
        </span>

        <span className="text-border-strong" aria-hidden="true">
          |
        </span>

        <span>
          MODEL:{" "}
          <span className="text-text-primary">
            {modelName ?? "UNAVAILABLE"}
          </span>
        </span>

        <span className="text-border-strong" aria-hidden="true">
          |
        </span>

        <span>
          LATENCY:{" "}
          <span className="text-text-primary">
            {lastLatencyMs !== null ? `${lastLatencyMs} ms` : "—"}
          </span>
        </span>
      </div>

      <div className="flex items-center gap-3">
        <span>
          STATE: <strong className={stateColorClass}>{appState}</strong>
        </span>
        <span className="hidden text-text-muted sm:inline">
          FAIZANLENS // UNDERSTAND YOUR CODE
        </span>
      </div>
    </footer>
  );
}
