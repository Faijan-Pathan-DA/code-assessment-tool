import {
  AlertCircle,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { AnalysisResponseData } from "../../types/analysis";
import { FindingCard } from "./FindingCard";
import { IssueSummary } from "./IssueSummary";
import { QualityScore } from "./QualityScore";

interface AnalysisPanelProps {
  hasCode: boolean;
  isAnalyzing: boolean;
  analysisError: string | null;
  canRetry: boolean;
  analysisResult: AnalysisResponseData | null;
  onAnalyzeClick: () => void;
}

export function AnalysisPanel({
  hasCode,
  isAnalyzing,
  analysisError,
  canRetry,
  analysisResult,
  onAnalyzeClick,
}: AnalysisPanelProps) {
  const issueCount = analysisResult?.issues.length ?? 0;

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
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Analyze Code</span>
            </>
          )}
        </button>

        {analysisError && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-2.5 rounded-[4px] border border-semantic-error/35 bg-[#FDF3F3] px-3 py-2.5 text-xs text-semantic-error"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-semantic-error" />
              <span className="flex-1 leading-relaxed">{analysisError}</span>
            </div>

            {canRetry && !isAnalyzing && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={onAnalyzeClick}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-semantic-error/35 bg-surface px-2.5 py-1 text-[11px] font-medium text-semantic-error transition-colors hover:bg-surface-subtle"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sections */}
      <div className="flex flex-1 flex-col gap-3">
        <QualityScore
          score={analysisResult ? analysisResult.quality_score : null}
          summary={analysisResult ? analysisResult.summary : null}
        />

        <IssueSummary
          counts={analysisResult ? analysisResult.issue_summary : null}
        />

        {/* Findings List / Loading / Empty State */}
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
              {isAnalyzing
                ? "Running..."
                : analysisResult
                  ? `${issueCount} ${issueCount === 1 ? "issue" : "issues"}`
                  : hasCode
                    ? "Buffer ready"
                    : "Empty"}
            </span>
          </div>

          {isAnalyzing ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <Loader2 className="mb-2.5 h-5 w-5 animate-spin text-accent" />
              <p className="text-xs font-medium text-ink-primary">
                Reviewing submitted code...
              </p>
              <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-ink-secondary">
                Inspecting syntax, logic, security, and maintainability.
              </p>
            </div>
          ) : analysisResult ? (
            issueCount > 0 ? (
              <div className="mt-3 space-y-2.5">
                {analysisResult.issues.map((issue) => (
                  <FindingCard key={issue.id} issue={issue} />
                ))}
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[4px] border border-semantic-success/35 bg-[#EEF7F2] text-semantic-success">
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <p className="text-sm font-medium text-ink-primary">
                  No issues flagged in this snippet.
                </p>
                <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-ink-secondary">
                  AI review found no obvious defects; verify edge cases and
                  runtime behavior independently.
                </p>
              </div>
            )
          ) : (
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
          )}
        </section>
      </div>
    </aside>
  );
}
