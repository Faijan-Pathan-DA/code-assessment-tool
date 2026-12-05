import { Command, Menu } from "lucide-react";
import type { HealthStatus } from "../../services/api";
import {
  ANALYSIS_MODES,
  EXPLAIN_LEVELS_META,
  type AnalysisMode,
  type ExplainLevel,
} from "../../types/analysis";
import type { NavSectionId } from "../../types/editor";
import { InfoTooltip } from "../common/InfoTooltip";

interface TopCommandBarProps {
  activeNav: NavSectionId;
  languageLabel: string;
  analysisMode: AnalysisMode;
  onModeChange: (mode: AnalysisMode) => void;
  explainLevel: ExplainLevel;
  onExplainLevelChange: (level: ExplainLevel) => void;
  onOpenCommandPalette: () => void;
  onOpenMobileMenu: () => void;
  healthStatus: HealthStatus;
  onPingHealth: () => void;
}

const SECTION_META: Record<
  NavSectionId,
  { breadcrumb: string; title: string }
> = {
  "new-analysis": { breadcrumb: "// 01 ANALYZER", title: "CODE WORKSTATION" },
  "recent-analyses": { breadcrumb: "// 02 HISTORY", title: "RECENT ANALYSES" },
  documentation: { breadcrumb: "// 03 REFERENCE", title: "DOCUMENTATION" },
  settings: { breadcrumb: "// 04 CONFIG", title: "SYSTEM SETTINGS" },
};

export function TopCommandBar({
  activeNav,
  languageLabel,
  analysisMode,
  onModeChange,
  explainLevel,
  onExplainLevelChange,
  onOpenCommandPalette,
  onOpenMobileMenu,
  healthStatus,
  onPingHealth,
}: TopCommandBarProps) {
  const section = SECTION_META[activeNav];

  const ledClass =
    healthStatus === "online"
      ? "bg-accent"
      : healthStatus === "waking"
        ? "bg-sev-medium"
        : "bg-signal";

  const statusLabel =
    healthStatus === "online"
      ? "ONLINE"
      : healthStatus === "waking"
        ? "WAKING"
        : "OFFLINE";

  const statusTextClass =
    healthStatus === "online"
      ? "text-accent"
      : healthStatus === "waking"
        ? "text-sev-medium"
        : "text-signal";

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-border-subtle bg-bg-surface px-3.5 py-2 lg:px-4">
      {/* Left: Mobile Drawer Toggle + Breadcrumb + Active Language */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border-subtle bg-bg-elevated text-text-primary hover:border-border-strong lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-text-muted">
              {section.breadcrumb}
            </span>
            {activeNav === "new-analysis" && (
              <span className="rounded-[2px] border border-border-subtle bg-bg-elevated px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-text-secondary">
                {languageLabel}
              </span>
            )}
          </div>
          <h1 className="truncate font-display text-xs font-bold tracking-[0.08em] text-text-primary sm:text-[13px]">
            {section.title}
          </h1>
        </div>
      </div>

      {/* Center/Right: Analysis Modes + Command Palette + Live Health */}
      <div className="flex flex-wrap items-center gap-2">
        {activeNav === "new-analysis" && (
          <div
            role="group"
            aria-label="Analysis mode"
            className="hidden items-center border border-border-subtle bg-bg-base p-0.5 md:flex"
          >
            {ANALYSIS_MODES.map((mode) => {
              const isSelected = analysisMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onModeChange(mode.id)}
                  title={mode.description}
                  aria-pressed={isSelected}
                  className={`cursor-pointer rounded-[1px] px-2 py-1 font-mono text-[10px] tracking-[0.11em] transition-colors ${
                    isSelected
                      ? "bg-accent text-accent-ink font-bold"
                      : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Mobile compact mode selector */}
        {activeNav === "new-analysis" && (
          <div className="flex items-center gap-1 md:hidden">
            {ANALYSIS_MODES.map((mode) => {
              const isSelected = analysisMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onModeChange(mode.id)}
                  aria-pressed={isSelected}
                  className={`cursor-pointer rounded-[2px] border px-1.5 py-1 font-mono text-[9px] tracking-[0.08em] ${
                    isSelected
                      ? "border-accent bg-accent text-accent-ink font-bold"
                      : "border-border-subtle bg-bg-base text-text-secondary"
                  }`}
                >
                  {mode.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Explanation Level: BEGINNER / STANDARD */}
        {activeNav === "new-analysis" && (
          <div className="flex items-center gap-1">
            <div
              role="group"
              aria-label="Explanation level"
              className="flex items-center border border-border-subtle bg-bg-base p-0.5"
            >
              {EXPLAIN_LEVELS_META.map((opt) => {
                const isSelected = explainLevel === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onExplainLevelChange(opt.id)}
                    title={opt.description}
                    aria-pressed={isSelected}
                    className={`cursor-pointer rounded-[1px] px-1.5 py-1 font-mono text-[9px] tracking-[0.1em] transition-colors sm:px-2 sm:text-[10px] ${
                      isSelected
                        ? "bg-accent text-accent-ink font-bold"
                        : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            <span className="hidden sm:inline-flex">
              <InfoTooltip
                label="Explain BEGINNER vs STANDARD mode"
                text="BEGINNER gives plain-English WHAT / WHY / HOW explanations and learning tips. STANDARD shows concise technical review notes."
                align="right"
              />
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenCommandPalette}
          title="Open command palette (Ctrl+K)"
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-elevated px-2 font-mono text-[10px] tracking-[0.1em] text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
        >
          <Command className="h-3 w-3 text-accent" />
          <span className="hidden sm:inline">COMMANDS</span>
          <kbd className="border border-border-strong bg-bg-base px-1 py-0.5 text-[9px] text-text-muted">
            CTRL+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onPingHealth}
          title="Re-check backend health"
          className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-2 font-mono text-[10px] tracking-[0.12em] transition-colors hover:border-border-strong"
        >
          <span className={`inline-block h-1.5 w-1.5 ${ledClass}`} aria-hidden="true" />
          <span className={statusTextClass}>{statusLabel}</span>
        </button>
      </div>
    </header>
  );
}
