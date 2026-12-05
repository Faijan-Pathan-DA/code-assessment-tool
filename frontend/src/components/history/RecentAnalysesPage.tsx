import { useState } from "react";
import { ArrowLeft, ArrowUpRight, History, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { getLanguageOption } from "../../types/editor";
import {
  MAX_RECENT_ANALYSES,
  type RecentAnalysisEntry,
} from "../../utils/recentAnalysesStorage";

interface RecentAnalysesPageProps {
  entries: readonly RecentAnalysisEntry[];
  onOpenEntry: (entry: RecentAnalysisEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onBackToAnalyzer: () => void;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function buildCodePreview(code: string): string {
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  const previewLines = lines.slice(0, 3);
  let text = previewLines.join("\n");
  if (text.length > 200) {
    text = `${text.slice(0, 197)}...`;
  } else if (lines.length > 3) {
    text = `${text}\n...`;
  }
  return text;
}

function getScoreBadgeClass(score: number): string {
  if (score >= 80) {
    return "border-accent-tone bg-accent-soft text-accent";
  }
  if (score >= 55) {
    return "border-sev-medium/45 bg-sev-medium/15 text-sev-medium";
  }
  return "border-sev-critical/50 bg-sev-critical/15 text-sev-critical";
}

function ScoreTrendSparkline({ entries }: { entries: readonly RecentAnalysisEntry[] }) {
  if (entries.length < 2) {
    return null;
  }

  // Entries are stored newest-first; render sparkline chronologically left -> right
  const chronological = [...entries].reverse();
  const width = 180;
  const height = 34;
  const pad = 4;

  const points = chronological.map((entry, idx) => {
    const x =
      pad +
      (idx / Math.max(1, chronological.length - 1)) * (width - pad * 2);
    const y =
      height -
      pad -
      (Math.max(0, Math.min(100, entry.analysis.quality_score)) / 100) *
        (height - pad * 2);
    return { x, y, score: entry.analysis.quality_score };
  });

  const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="flex items-center gap-3 border border-border-subtle bg-bg-base px-3 py-1.5">
      <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-text-muted">
        SCORE TREND
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-8 w-36 shrink-0"
        role="img"
        aria-label="Recent quality score trend"
      >
        <line
          x1={pad}
          y1={height / 2}
          x2={width - pad}
          y2={height / 2}
          stroke="#2A2E25"
          strokeDasharray="2 2"
          strokeWidth="1"
        />
        <polyline
          fill="none"
          stroke="#C6FF3D"
          strokeWidth="1.75"
          points={polylinePoints}
        />
        {points.map((pt, idx) => (
          <circle
            key={`${pt.x}-${idx}`}
            cx={pt.x}
            cy={pt.y}
            r="2.2"
            fill={idx === points.length - 1 ? "#C6FF3D" : "#ECE8DC"}
          />
        ))}
      </svg>
    </div>
  );
}

export function RecentAnalysesPage({
  entries,
  onOpenEntry,
  onDeleteEntry,
  onClearAll,
  onBackToAnalyzer,
}: RecentAnalysesPageProps) {
  const [confirmingClearAll, setConfirmingClearAll] = useState(false);

  const handleConfirmClearAll = () => {
    onClearAll();
    setConfirmingClearAll(false);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 pb-10 lg:p-6 lg:pb-12">
      <div className="mx-auto max-w-4xl space-y-4">
        {/* Top Summary & Actions */}
        <section className="corner-brackets border border-border-subtle bg-bg-surface p-4 lg:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-accent-tone bg-bg-elevated text-accent">
                <History className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-sm font-bold tracking-[0.06em] text-text-primary">
                    RECENT ANALYSES
                  </h2>
                  <span className="rounded-[2px] border border-border-subtle bg-bg-base px-1.5 py-0.5 font-mono text-[11px] text-text-secondary">
                    {entries.length}/{MAX_RECENT_ANALYSES}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Analysis history is stored locally in your browser (latest {MAX_RECENT_ANALYSES} successful runs).
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ScoreTrendSparkline entries={entries} />

              {entries.length > 0 && !confirmingClearAll && (
                <button
                  type="button"
                  onClick={() => setConfirmingClearAll(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-3 py-1.5 font-mono text-[11px] font-medium text-text-secondary transition-colors hover:border-signal/60 hover:text-signal"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>CLEAR ALL</span>
                </button>
              )}

              {confirmingClearAll && (
                <div className="flex items-center gap-2 border border-signal/50 bg-signal-soft px-2.5 py-1">
                  <span className="font-mono text-[11px] font-medium text-text-primary">
                    CLEAR HISTORY?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmingClearAll(false)}
                    className="cursor-pointer rounded-[2px] border border-border-subtle bg-bg-surface px-2 py-0.5 font-mono text-[10px] text-text-secondary hover:text-text-primary"
                  >
                    CANCEL
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmClearAll}
                    className="cursor-pointer rounded-[2px] bg-signal px-2 py-0.5 font-mono text-[10px] font-bold text-bg-base"
                  >
                    CONFIRM
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onBackToAnalyzer}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-elevated px-3 py-1.5 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-accent-tone hover:text-accent"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>ANALYZER</span>
              </button>
            </div>
          </div>
        </section>

        {/* Empty State or History List */}
        {entries.length === 0 ? (
          <section className="flex flex-col items-center justify-center border border-border-subtle bg-bg-surface px-6 py-14 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[2px] border border-border-subtle bg-bg-base text-text-muted">
              <History className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <h3 className="font-mono text-xs font-semibold tracking-wider text-text-primary">
              NO SAVED ANALYSES YET
            </h3>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-text-secondary">
              Run a successful code analysis in the workstation and it will be saved here automatically for instant replay.
            </p>
            <button
              type="button"
              onClick={onBackToAnalyzer}
              className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3.5 py-2 font-mono text-[11px] font-bold tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
            >
              <span>OPEN ANALYZER</span>
            </button>
          </section>
        ) : (
          <div className="space-y-3">
            {entries.map((entry, idx) => {
              const langOption = getLanguageOption(entry.language);
              const totalIssues = entry.analysis.issues.length;
              const criticalCount = entry.analysis.issue_summary.critical;
              const previousEntry = entries[idx + 1];
              const delta = previousEntry
                ? entry.analysis.quality_score - previousEntry.analysis.quality_score
                : null;

              return (
                <article
                  key={entry.id}
                  className="border border-border-subtle bg-bg-surface p-4 transition-colors hover:border-border-strong"
                >
                  {/* Top Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-[2px] border border-accent-tone bg-accent-soft px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-accent">
                        {langOption.label}
                      </span>
                      <span className="font-mono text-xs text-text-primary">
                        {entry.fileName}
                      </span>
                      {entry.analysis.analysis_mode && (
                        <span className="rounded-[2px] border border-border-subtle bg-bg-base px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-text-muted">
                          {entry.analysis.analysis_mode.replace("_", " ")}
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-text-muted">
                        {formatDateTime(entry.createdAt)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-[2px] border border-border-subtle bg-bg-base px-2 py-0.5 font-mono text-[11px] text-text-secondary">
                        {totalIssues} {totalIssues === 1 ? "issue" : "issues"}
                      </span>

                      {criticalCount > 0 && (
                        <span className="rounded-[2px] border border-sev-critical/50 bg-sev-critical/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-sev-critical">
                          {criticalCount} critical
                        </span>
                      )}

                      {delta !== null && delta !== 0 && (
                        <span
                          title="Score delta vs previous recorded run"
                          className={`inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            delta > 0
                              ? "border-accent-tone bg-accent-soft text-accent"
                              : "border-signal/45 bg-signal-soft text-signal"
                          }`}
                        >
                          {delta > 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          <span>{delta > 0 ? `+${delta}` : delta}</span>
                        </span>
                      )}

                      <span
                        className={`rounded-[2px] border px-2 py-0.5 font-mono text-xs font-bold ${getScoreBadgeClass(
                          entry.analysis.quality_score,
                        )}`}
                      >
                        {entry.analysis.quality_score}/100
                      </span>
                    </div>
                  </div>

                  {/* Code Preview */}
                  <pre className="mt-3 overflow-x-auto border border-border-subtle bg-bg-base p-2.5 font-mono text-[11px] leading-relaxed text-text-primary">
                    <code>{buildCodePreview(entry.code)}</code>
                  </pre>

                  {/* Actions */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="max-w-xl truncate text-xs text-text-secondary">
                      {entry.analysis.summary}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={`Delete analysis for ${entry.fileName}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-2.5 py-1.5 font-mono text-[11px] font-medium text-text-secondary transition-colors hover:border-signal/60 hover:text-signal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>DELETE</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenEntry(entry)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3 py-1.5 font-mono text-[11px] font-bold tracking-wider text-accent-ink transition-colors hover:bg-accent-hover"
                      >
                        <span>OPEN ANALYSIS</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
