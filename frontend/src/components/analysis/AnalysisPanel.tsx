import { AlertCircle, Info, Loader2, Play, ShieldCheck } from "lucide-react";
import type { AnalysisNotice } from "../../services/api";
import { IssueSummary } from "./IssueSummary";
import { QualityScore } from "./QualityScore";

interface AnalysisPanelProps {
  hasCode: boolean;
  isAnalyzing: boolean;
  analyzeNotice: AnalysisNotice | null;
  onAnalyzeClick: () => void;
}

export function AnalysisPanel({
  hasCode,
  isAnalyzing,
  analyzeNotice,
  onAnalyzeClick,
}: AnalysisPanelProps) {
  const isError = analyzeNotice?.kind === "error";

  return (
    <aside
      aria-label="Analysis results"
      className="flex w-full shrink-0 flex-col border-t border-border bg-bg-main p-3.5 lg:w-[340px] lg:overflow-y-auto lg:border-t-0 lg:border-l"
    >
      {/* Primary Analyze Action */}
      <div className="mb-3.5">
        <button
          type="button"
          onClick={onAnalyzeClick}
          disabled={isAnalyzing}
          aria-busy={isAnalyzing}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-accent px-4 py-2.5 text-xs font-semibold tracking-wide text-surface transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Connecting...</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Analyze Code</span>
            </>
          )}
        </button>

        {analyzeNotice && (
          <div
            role={isError ? "alert" : "status"}
            aria-live="polite"
            className={`mt-2.5 flex items-start gap-2 rounded-[4px] border px-3 py-2 text-xs ${
              isError
                ? "border-semantic-error/35 bg-[#FDF3F3] text-semantic-error"
                : "border-accent/35 bg-[#FBF4EE] text-ink-primary"
            }`}
          >
            {isError ? (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-semantic-error" />
            ) : (
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            )}
            <span>{analyzeNotice.message}</span>
          </div>
        )}
      </div>

      {/* Sections */}
      <div className="flex flex-1 flex-col gap-3">
        <QualityScore />
        <IssueSummary />

        {/* Findings Empty State */}
        <section
          aria-labelledby="findings-heading"
          className="flex flex-1 flex-col rounded-[4px] border border-border bg-surface p-3.5"
        >
          <div className="flex items-center justify-between">
            <h2
              id="findings-heading"
              className="text-xs font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Findings
            </h2>
            <span className="font-mono text-[11px] text-ink-muted">
              {hasCode ? "Buffer ready" : "Empty"}
            </span>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[4px] border border-border bg-surface-subtle text-ink-secondary">
              <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <p className="text-sm font-medium text-ink-primary">
              Your code is ready for review.
            </p>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-ink-secondary">
              Run an analysis to identify potential issues and improvements.
            </p>
          </div>
        </section>
      </div>
    </aside>
  );
}
