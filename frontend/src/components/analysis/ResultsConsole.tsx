import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Flame,
  Loader2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type {
  AnalysisIssue,
  AnalysisResponseData,
  ExplainLevel,
} from "../../types/analysis";
import { updatePanelSpotlight } from "../../utils/motion";
import type { AnimationLevel } from "../../utils/settingsStorage";
import { CategoryBars } from "./CategoryBars";
import { ComplexityReadout } from "./ComplexityReadout";
import { DiffPanel } from "./DiffPanel";
import { FindingCard } from "./FindingCard";
import { IssueSummary } from "./IssueSummary";
import { ScoreGauge } from "./ScoreGauge";
import { TestsPanel } from "./TestsPanel";

export type ConsoleTabId = "issues" | "diff" | "tests";

interface ResultsConsoleProps {
  code: string;
  fileName: string;
  monacoLanguage: string;
  fontSize: number;
  hasCode: boolean;
  isAnalyzing: boolean;
  analysisError: string | null;
  canRetry: boolean;
  analysisResult: AnalysisResponseData | null;
  selectedIssueId: string | null;
  highlightsStale: boolean;
  explainLevel: ExplainLevel;
  motionMode: AnimationLevel;
  onSelectIssue: (issue: AnalysisIssue) => void;
  onRetryAnalyze: () => void;
  onExportMarkdown: () => void;
  onApplyImprovedCode: (nextCode: string) => void;
}

const TABS: readonly { id: ConsoleTabId; label: string }[] = [
  { id: "issues", label: "ISSUES" },
  { id: "diff", label: "DIFF" },
  { id: "tests", label: "TESTS" },
];

export function ResultsConsole({
  code,
  fileName,
  monacoLanguage,
  fontSize,
  hasCode,
  isAnalyzing,
  analysisError,
  canRetry,
  analysisResult,
  selectedIssueId,
  highlightsStale,
  explainLevel,
  motionMode,
  onSelectIssue,
  onRetryAnalyze,
  onExportMarkdown,
  onApplyImprovedCode,
}: ResultsConsoleProps) {
  const [activeTab, setActiveTab] = useState<ConsoleTabId>("issues");
  const issueCount = analysisResult?.issues.length ?? 0;

  return (
    <aside
      aria-label="Analysis results console"
      onMouseMove={updatePanelSpotlight}
      className="corner-brackets panel-spotlight flex h-full min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden border border-border-subtle bg-bg-surface"
    >
      {/* Sticky Console Header */}
      <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-border-subtle bg-bg-elevated/95 px-3 py-2">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-secondary">
          // 02 RESULTS
        </span>

        {analysisResult && !isAnalyzing && (
          <button
            type="button"
            onClick={onExportMarkdown}
            title="Export assessment report as Markdown (.md)"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-2 py-1 font-mono text-[10px] font-medium text-text-primary transition-colors hover:border-accent-tone hover:text-accent"
          >
            <Download className="h-3 w-3 text-accent" />
            <span>EXPORT .MD</span>
          </button>
        )}
      </div>

      {/* Scrollable Console Body */}
      <div className="relative z-10 min-h-0 flex-1 space-y-2.5 overflow-y-auto overflow-x-hidden p-3 pb-6">
        {analysisError && (
          <div
            role="alert"
            aria-live="polite"
            className="border border-signal/55 bg-signal-soft p-3 text-xs text-text-primary"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-signal" />
              <span className="flex-1 leading-relaxed">{analysisError}</span>
            </div>

            {canRetry && !isAnalyzing && (
              <div className="mt-2.5 flex justify-end">
                <button
                  type="button"
                  onClick={onRetryAnalyze}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-signal/60 bg-bg-base px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-signal transition-colors hover:bg-bg-elevated"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>RETRY</span>
                </button>
              </div>
            )}
          </div>
        )}

        <ScoreGauge
          score={analysisResult ? analysisResult.quality_score : null}
          summary={analysisResult ? analysisResult.summary : null}
          motionMode={motionMode}
        />

        {analysisResult?.fix_first && (
          <section
            aria-labelledby="fix-first-heading"
            className="border border-signal/45 bg-signal-soft p-3"
          >
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-signal">
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <h2 id="fix-first-heading">// FIX THIS FIRST</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-text-primary">
              {analysisResult.fix_first}
            </p>
          </section>
        )}

        {analysisResult?.good_things && analysisResult.good_things.length > 0 && (
          <section
            aria-labelledby="good-things-heading"
            className="border border-accent-tone bg-accent-soft p-3"
          >
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <h2 id="good-things-heading">// WHAT YOU DID WELL</h2>
            </div>
            <ul className="mt-1.5 space-y-1">
              {analysisResult.good_things.map((item, idx) => (
                <li
                  key={`${idx}-${item.slice(0, 24)}`}
                  className="flex items-start gap-1.5 text-xs leading-relaxed text-text-primary"
                >
                  <span className="font-mono text-accent" aria-hidden="true">
                    +
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
          <CategoryBars
            scores={analysisResult ? analysisResult.category_scores : null}
            motionMode={motionMode}
          />
          <div className="grid grid-cols-1 gap-2.5">
            <ComplexityReadout
              timeComplexity={analysisResult?.time_complexity}
              spaceComplexity={analysisResult?.space_complexity}
            />
            <IssueSummary
              counts={analysisResult ? analysisResult.issue_summary : null}
            />
          </div>
        </div>

        {/* Results Tabs: ISSUES / DIFF / TESTS */}
        <section
          aria-label="Detailed findings"
          className="flex flex-1 flex-col border border-border-subtle bg-bg-surface"
        >
          <div
            role="tablist"
            aria-label="Analysis output tabs"
            className="flex items-center justify-between border-b border-border-subtle bg-bg-elevated/60 px-2"
          >
            <div className="flex items-center">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const badge =
                  tab.id === "issues" && analysisResult
                    ? ` (${issueCount})`
                    : tab.id === "tests" && analysisResult?.suggested_tests
                      ? ` (${analysisResult.suggested_tests.length})`
                      : "";

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative cursor-pointer px-3 py-2 font-mono text-[10px] font-semibold tracking-[0.14em] transition-colors ${
                      isActive
                        ? "text-accent"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    <span>
                      {tab.label}
                      {badge}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId={
                          motionMode === "off"
                            ? undefined
                            : "console-tab-underline"
                        }
                        transition={{
                          duration: motionMode === "full" ? 0.18 : 0.06,
                        }}
                        className="absolute inset-x-1 bottom-0 h-[2px] bg-accent"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <span className="pr-1 font-mono text-[10px] text-text-muted">
              {isAnalyzing
                ? "SCANNING"
                : analysisResult
                  ? "READY"
                  : hasCode
                    ? "BUFFER"
                    : "IDLE"}
            </span>
          </div>

          <div role="tabpanel" className="flex flex-1 flex-col p-3">
            {isAnalyzing ? (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <Loader2 className="mb-2.5 h-5 w-5 animate-spin text-accent" />
                <p className="font-mono text-xs font-medium tracking-wider text-text-primary">
                  ANALYZING SOURCE BUFFER...
                </p>
                <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-text-secondary">
                  Evaluating syntax, bugs, security vectors, and structure.
                </p>
              </div>
            ) : activeTab === "diff" ? (
              <DiffPanel
                originalCode={code}
                improvedCode={analysisResult?.improved_code}
                fileName={fileName}
                monacoLanguage={monacoLanguage}
                fontSize={fontSize}
                onApplyImprovedCode={onApplyImprovedCode}
              />
            ) : activeTab === "tests" ? (
              <TestsPanel tests={analysisResult?.suggested_tests} />
            ) : analysisResult ? (
              <>
                {highlightsStale && issueCount > 0 && (
                  <p className="mb-2.5 border border-border-subtle bg-bg-base px-2.5 py-1.5 font-mono text-[10px] text-text-muted">
                    BUFFER MODIFIED — LINE HIGHLIGHTS CLEARED UNTIL RE-SCAN
                  </p>
                )}

                {issueCount > 0 ? (
                  <div className="space-y-2.5">
                    {analysisResult.issues.map((issue, idx) => (
                      <FindingCard
                        key={issue.id}
                        issue={issue}
                        index={idx}
                        isSelected={selectedIssueId === issue.id}
                        explainLevel={explainLevel}
                        motionMode={motionMode}
                        onSelect={onSelectIssue}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                    <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-[2px] border border-accent-tone bg-accent-soft text-accent">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <p className="font-mono text-xs font-medium text-text-primary">
                      NO ISSUES FLAGGED
                    </p>
                    <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-text-secondary">
                      AI review found no obvious defects; verify edge cases and runtime behavior independently.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
                <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-[2px] border border-border-subtle bg-bg-base text-text-secondary">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <p className="font-mono text-xs font-medium text-text-primary">
                  AWAITING DIAGNOSTIC SCAN
                </p>
                <p className="mt-1 max-w-[240px] text-xs leading-relaxed text-text-secondary">
                  Submit code or load one of the 8 forensic samples to inspect findings, diffs, and suggested tests.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}
