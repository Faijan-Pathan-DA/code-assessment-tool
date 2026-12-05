import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { ResultsConsole } from "./components/analysis/ResultsConsole";
import { WorkspaceOverview } from "./components/dashboard/WorkspaceOverview";
import { DocumentationPage } from "./components/docs/DocumentationPage";
import {
  CodeEditor,
  type CodeEditorHandle,
} from "./components/editor/CodeEditor";
import { RecentAnalysesPage } from "./components/history/RecentAnalysesPage";
import {
  BOOT_SESSION_KEY,
  BootSequence,
} from "./components/layout/BootSequence";
import {
  CommandPalette,
  type PaletteCommand,
} from "./components/layout/CommandPalette";
import { Sidebar } from "./components/layout/Sidebar";
import { TelemetryFooter } from "./components/layout/TelemetryFooter";
import { TopCommandBar } from "./components/layout/TopCommandBar";
import { SettingsPage } from "./components/settings/SettingsPage";
import {
  checkBackendHealth,
  requestCodeAnalysis,
  type HealthStatus,
} from "./services/api";
import {
  ANALYSIS_MODES,
  EXPLAIN_LEVELS_META,
  type AnalysisIssue,
  type AnalysisMode,
  type AnalysisResponseData,
} from "./types/analysis";
import {
  ALLOWED_FILE_EXTENSIONS,
  PYTHON_SAMPLE_CODE,
  PYTHON_SAMPLE_FILENAME,
  SUPPORTED_LANGUAGES,
  getLanguageOption,
  resolveLanguageFromFilename,
  type NavSectionId,
  type SupportedLanguageId,
} from "./types/editor";
import type { SampleSnippet } from "./types/samples";
import {
  resolveEffectiveMotion,
  usePrefersReducedMotion,
} from "./utils/motion";
import {
  clearRecentAnalyses,
  deleteRecentAnalysis,
  loadRecentAnalyses,
  saveRecentAnalysis,
  type RecentAnalysisEntry,
} from "./utils/recentAnalysesStorage";
import { buildMarkdownReport, downloadTextFile } from "./utils/reportExport";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  type AppSettings,
} from "./utils/settingsStorage";

const MAX_CODE_BYTES = 100 * 1024; // 100 KB submission limit (matches backend)
const MAX_LOCAL_FILE_BYTES = 512 * 1024; // 512 KB local editor guard

export default function App() {
  const editorRef = useRef<CodeEditorHandle | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const effectiveMotion = resolveEffectiveMotion(
    settings.animationLevel,
    prefersReducedMotion,
  );

  const [showBoot, setShowBoot] = useState<boolean>(() => {
    if (typeof window === "undefined") {
      return false;
    }
    try {
      return !window.sessionStorage.getItem(BOOT_SESSION_KEY);
    } catch {
      return false;
    }
  });

  const [recentAnalyses, setRecentAnalyses] = useState<RecentAnalysisEntry[]>(
    () => loadRecentAnalyses(),
  );

  const [activeNav, setActiveNav] = useState<NavSectionId>("new-analysis");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<"editor" | "results">("editor");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>("deep_audit");
  const [language, setLanguage] = useState<SupportedLanguageId>(
    () => settings.defaultLanguage,
  );
  const [monacoLanguage, setMonacoLanguage] = useState<string>(
    () => getLanguageOption(settings.defaultLanguage).monacoLanguage,
  );
  const [fileName, setFileName] = useState<string>(
    () => getLanguageOption(settings.defaultLanguage).defaultFileName,
  );
  const [code, setCode] = useState<string>("");

  const [fileError, setFileError] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [canRetryAnalysis, setCanRetryAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] =
    useState<AnalysisResponseData | null>(null);
  const [decorationsActive, setDecorationsActive] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  const [healthStatus, setHealthStatus] = useState<HealthStatus>("waking");
  const [backendModel, setBackendModel] = useState<string | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);

  const activeLanguageOption = getLanguageOption(language);

  const highlightedIssues =
    !isAnalyzing && decorationsActive && analysisResult
      ? analysisResult.issues
      : [];

  // Apply theme attributes to <html> so CSS variables & grain/motion settings take effect globally
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.accentIntensity = settings.accentIntensity;
    root.dataset.animation = effectiveMotion;
    root.dataset.grain = settings.grainEffect ? "on" : "off";
  }, [settings.accentIntensity, settings.grainEffect, effectiveMotion]);

  const finishBoot = useCallback(() => {
    try {
      window.sessionStorage.setItem(BOOT_SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    setShowBoot(false);
  }, []);

  const pingHealth = useCallback(async () => {
    const result = await checkBackendHealth(() => {
      setHealthStatus("waking");
    });
    setHealthStatus(result.status);
    setBackendModel(result.model);
    if (result.latencyMs !== null) {
      setLastLatencyMs((prev) => prev ?? result.latencyMs);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void checkBackendHealth(() => {
      if (active) {
        setHealthStatus("waking");
      }
    }).then((result) => {
      if (!active) {
        return;
      }
      setHealthStatus(result.status);
      setBackendModel(result.model);
      if (result.latencyMs !== null) {
        setLastLatencyMs((prev) => prev ?? result.latencyMs);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const saved = saveSettings({ ...prev, ...patch });
        if (patch.defaultLanguage && code.length === 0) {
          const option = getLanguageOption(saved.defaultLanguage);
          setLanguage(saved.defaultLanguage);
          setMonacoLanguage(option.monacoLanguage);
          setFileName(option.defaultFileName);
        }
        return saved;
      });
    },
    [code.length],
  );

  const handleResetSettings = () => {
    const saved = saveSettings(DEFAULT_SETTINGS);
    setSettings(saved);
    if (code.length === 0) {
      const option = getLanguageOption(saved.defaultLanguage);
      setLanguage(saved.defaultLanguage);
      setMonacoLanguage(option.monacoLanguage);
      setFileName(option.defaultFileName);
    }
  };

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    if (decorationsActive) {
      setDecorationsActive(false);
    }
    if (selectedIssueId !== null) {
      setSelectedIssueId(null);
    }
    if (nextCode.length === 0) {
      setAnalysisResult(null);
      setAnalysisError(null);
      setCanRetryAnalysis(false);
    }
  };

  const handleLanguageChange = useCallback((nextLanguage: SupportedLanguageId) => {
    const option = getLanguageOption(nextLanguage);
    setLanguage(nextLanguage);
    setMonacoLanguage(option.monacoLanguage);
    setFileName(option.defaultFileName);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
  }, []);

  const handleFileSelected = async (file: File) => {
    setFileError(null);
    const resolved = resolveLanguageFromFilename(file.name);

    if (!resolved) {
      setFileError(
        `Unsupported file "${file.name}". Supported extensions: ${ALLOWED_FILE_EXTENSIONS.join(", ")}.`,
      );
      return;
    }

    if (file.size > MAX_LOCAL_FILE_BYTES) {
      setFileError(
        `File "${file.name}" exceeds the 512 KB local editor limit.`,
      );
      return;
    }

    try {
      const content = await file.text();
      setLanguage(resolved.languageId);
      setMonacoLanguage(resolved.monacoLanguage);
      setFileName(file.name);
      setCode(content);
      setAnalysisError(null);
      setCanRetryAnalysis(false);
      setAnalysisResult(null);
      setDecorationsActive(false);
      setSelectedIssueId(null);
      setActiveNav("new-analysis");
      setMobilePane("editor");
    } catch {
      setFileError(`Unable to read "${file.name}". Please check file permissions.`);
    }
  };

  const performClearCode = useCallback(() => {
    setCode("");
    setFileName(activeLanguageOption.defaultFileName);
    setMonacoLanguage(activeLanguageOption.monacoLanguage);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setAnalysisResult(null);
    setDecorationsActive(false);
    setSelectedIssueId(null);
    setShowClearConfirm(false);
  }, [activeLanguageOption]);

  const handleClearCode = useCallback(() => {
    if (code.length === 0) {
      return;
    }
    if (settings.confirmBeforeClear) {
      setShowClearConfirm(true);
      return;
    }
    performClearCode();
  }, [code.length, settings.confirmBeforeClear, performClearCode]);

  const handleLoadSample = useCallback((sample: SampleSnippet) => {
    const resolved = resolveLanguageFromFilename(sample.fileName);
    setLanguage(sample.language);
    setMonacoLanguage(
      resolved?.monacoLanguage ?? getLanguageOption(sample.language).monacoLanguage,
    );
    setFileName(sample.fileName);
    setCode(sample.code);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setAnalysisResult(null);
    setDecorationsActive(false);
    setSelectedIssueId(null);
    setActiveNav("new-analysis");
    setMobilePane("editor");
  }, []);

  const handleLoadExample = useCallback(() => {
    setLanguage("python");
    setMonacoLanguage("python");
    setFileName(PYTHON_SAMPLE_FILENAME);
    setCode(PYTHON_SAMPLE_CODE);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setAnalysisResult(null);
    setDecorationsActive(false);
    setSelectedIssueId(null);
    setActiveNav("new-analysis");
    setMobilePane("editor");
  }, []);

  const handleSelectIssue = (issue: AnalysisIssue) => {
    if (issue.line_start === null || issue.line_start < 1) {
      return;
    }
    setSelectedIssueId(issue.id);
    setMobilePane("editor");
    window.setTimeout(() => {
      editorRef.current?.focusAndRevealLines(issue.line_start, issue.line_end);
    }, 30);
  };

  const handleApplyImprovedCode = (nextCode: string) => {
    setCode(nextCode);
    setAnalysisResult(null);
    setDecorationsActive(false);
    setSelectedIssueId(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setMobilePane("editor");
  };

  const handleExportMarkdown = useCallback(() => {
    if (!analysisResult) {
      return;
    }
    const markdown = buildMarkdownReport({
      fileName,
      language,
      analysis: analysisResult,
    });
    const baseName = fileName.replace(/\.[^.]+$/, "") || "faizanlens";
    downloadTextFile(`${baseName}-faizanlens-report.md`, markdown);
  }, [analysisResult, fileName, language]);

  const handleOpenRecentAnalysis = (entry: RecentAnalysisEntry) => {
    const resolvedFromName = resolveLanguageFromFilename(entry.fileName);
    const monacoLang =
      resolvedFromName?.monacoLanguage ??
      getLanguageOption(entry.language).monacoLanguage;

    setLanguage(entry.language);
    setMonacoLanguage(monacoLang);
    setFileName(entry.fileName);
    setCode(entry.code);
    setAnalysisResult(entry.analysis);
    if (entry.analysis.analysis_mode) {
      setAnalysisMode(entry.analysis.analysis_mode);
    }
    setDecorationsActive(true);
    setSelectedIssueId(null);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setActiveNav("new-analysis");
    setMobilePane("results");
  };

  const handleDeleteRecentAnalysis = (id: string) => {
    setRecentAnalyses(deleteRecentAnalysis(id));
  };

  const handleClearRecentAnalyses = () => {
    setRecentAnalyses(clearRecentAnalyses());
  };

  const handleAnalyzeClick = useCallback(async () => {
    if (isAnalyzing) {
      return;
    }

    if (!code.trim()) {
      setAnalysisError(
        "Please enter or upload source code before running an analysis.",
      );
      setCanRetryAnalysis(false);
      setMobilePane("results");
      return;
    }

    if (!SUPPORTED_LANGUAGES.some((item) => item.id === language)) {
      setAnalysisError(`Unsupported language "${language}".`);
      setCanRetryAnalysis(false);
      return;
    }

    const codeBytes = new TextEncoder().encode(code).length;
    if (codeBytes > MAX_CODE_BYTES) {
      setAnalysisError(
        "Code submission exceeds the 100 KB maximum size limit. Please shorten your input.",
      );
      setCanRetryAnalysis(false);
      return;
    }

    setDecorationsActive(false);
    setSelectedIssueId(null);
    setIsAnalyzing(true);
    setAnalysisError(null);
    setCanRetryAnalysis(false);

    try {
      const outcome = await requestCodeAnalysis({
        code,
        language,
        analysis_mode: analysisMode,
        explain_level: settings.explainLevel,
      });
      setLastLatencyMs(outcome.latencyMs);
      if (outcome.ok) {
        setAnalysisResult(outcome.data);
        setDecorationsActive(true);
        setHealthStatus("online");
        setMobilePane("results");
        const updatedHistory = saveRecentAnalysis({
          code,
          language,
          fileName,
          analysis: outcome.data,
        });
        setRecentAnalyses(updatedHistory);
      } else {
        setAnalysisError(outcome.error);
        setCanRetryAnalysis(outcome.retryable);
        setMobilePane("results");
      }
    } finally {
      setIsAnalyzing(false);
    }
  }, [isAnalyzing, code, language, analysisMode, settings.explainLevel, fileName]);

  // Global keyboard shortcuts: Ctrl+K (command palette), Ctrl+Enter (run analysis), Escape (close dialogs)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      if (event.key === "Escape") {
        if (commandPaletteOpen) {
          setCommandPaletteOpen(false);
          return;
        }
        if (showClearConfirm) {
          setShowClearConfirm(false);
          return;
        }
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        const target = event.target as HTMLElement | null;
        const insideMonaco = Boolean(target?.closest(".monaco-editor"));
        const isRegularInput =
          target &&
          (target.tagName === "INPUT" || target.tagName === "SELECT") &&
          !insideMonaco;
        if (isRegularInput || commandPaletteOpen || activeNav !== "new-analysis") {
          return;
        }
        event.preventDefault();
        void handleAnalyzeClick();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    commandPaletteOpen,
    showClearConfirm,
    mobileMenuOpen,
    activeNav,
    handleAnalyzeClick,
  ]);

  const paletteCommands = useMemo<PaletteCommand[]>(() => {
    const base: PaletteCommand[] = [
      {
        id: "nav-analyzer",
        group: "NAV",
        label: "Go to New Analysis",
        action: () => setActiveNav("new-analysis"),
      },
      {
        id: "nav-history",
        group: "NAV",
        label: "Go to Recent Analyses",
        action: () => setActiveNav("recent-analyses"),
      },
      {
        id: "nav-docs",
        group: "NAV",
        label: "Go to Documentation",
        action: () => setActiveNav("documentation"),
      },
      {
        id: "nav-settings",
        group: "NAV",
        label: "Go to Settings",
        action: () => setActiveNav("settings"),
      },
      {
        id: "action-analyze",
        group: "ACTION",
        label: "Run Code Analysis",
        hint: "CTRL+ENTER",
        disabled: isAnalyzing,
        action: () => {
          setActiveNav("new-analysis");
          void handleAnalyzeClick();
        },
      },
      {
        id: "action-example",
        group: "ACTION",
        label: "Load Python Example",
        action: handleLoadExample,
      },
      {
        id: "action-clear",
        group: "ACTION",
        label: "Clear Editor Code",
        disabled: code.length === 0,
        action: handleClearCode,
      },
      {
        id: "action-export",
        group: "EXPORT",
        label: "Export Markdown Report (.md)",
        disabled: !analysisResult,
        action: handleExportMarkdown,
      },
    ];

    const langCommands: PaletteCommand[] = SUPPORTED_LANGUAGES.map((lang) => ({
      id: `lang-${lang.id}`,
      group: "LANG",
      label: `Switch Language to ${lang.label}`,
      hint: language === lang.id ? "ACTIVE" : undefined,
      keywords: `language ${lang.label}`,
      action: () => {
        handleLanguageChange(lang.id);
        setActiveNav("new-analysis");
      },
    }));

    const modeCommands: PaletteCommand[] = ANALYSIS_MODES.map((mode) => ({
      id: `mode-${mode.id}`,
      group: "MODE",
      label: `Set Mode: ${mode.label}`,
      hint: analysisMode === mode.id ? "ACTIVE" : undefined,
      keywords: `mode ${mode.label} ${mode.description}`,
      action: () => {
        setAnalysisMode(mode.id);
        setActiveNav("new-analysis");
      },
    }));

    const explainCommands: PaletteCommand[] = EXPLAIN_LEVELS_META.map((opt) => ({
      id: `explain-${opt.id}`,
      group: "EXPLAIN",
      label: `Set Explanation Level: ${opt.label}`,
      hint: settings.explainLevel === opt.id ? "ACTIVE" : undefined,
      keywords: `explain level ${opt.label} ${opt.description}`,
      action: () => {
        handleUpdateSettings({ explainLevel: opt.id });
        setActiveNav("new-analysis");
      },
    }));

    return [...base, ...explainCommands, ...modeCommands, ...langCommands];
  }, [
    isAnalyzing,
    code.length,
    analysisResult,
    language,
    analysisMode,
    settings.explainLevel,
    handleUpdateSettings,
    handleAnalyzeClick,
    handleLoadExample,
    handleClearCode,
    handleExportMarkdown,
    handleLanguageChange,
  ]);

  const appState: "READY" | "SCANNING" | "COMPLETE" | "ERROR" = isAnalyzing
    ? "SCANNING"
    : analysisError
      ? "ERROR"
      : analysisResult
        ? "COMPLETE"
        : "READY";

  return (
    <div className="forensic-grid-bg relative flex h-dvh w-full overflow-hidden text-text-primary">
      {/* Subtle CRT scanlines and film grain */}
      <div className="forensic-scanlines fixed inset-0 z-10 opacity-35" aria-hidden="true" />
      <div className="forensic-grain fixed inset-0 z-10" aria-hidden="true" />

      <AnimatePresence>
        {showBoot && effectiveMotion !== "off" && (
          <BootSequence motionMode={effectiveMotion} onComplete={finishBoot} />
        )}
      </AnimatePresence>

      <div className="relative z-20 flex h-full min-h-0 w-full flex-1 overflow-hidden">
        <Sidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          recentCount={recentAnalyses.length}
          motionMode={effectiveMotion}
        />

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <TopCommandBar
            activeNav={activeNav}
            languageLabel={activeLanguageOption.label}
            analysisMode={analysisMode}
            onModeChange={setAnalysisMode}
            explainLevel={settings.explainLevel}
            onExplainLevelChange={(explainLevel) =>
              handleUpdateSettings({ explainLevel })
            }
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            healthStatus={healthStatus}
            onPingHealth={() => void pingHealth()}
          />

          <AnimatePresence mode="wait">
            <motion.div
              key={activeNav}
              initial={
                effectiveMotion === "full" ? { opacity: 0, y: 4 } : false
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                effectiveMotion === "full" ? { opacity: 0 } : undefined
              }
              transition={{
                duration: effectiveMotion === "full" ? 0.14 : 0.04,
              }}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
            >
              {activeNav === "recent-analyses" ? (
                <RecentAnalysesPage
                  entries={recentAnalyses}
                  onOpenEntry={handleOpenRecentAnalysis}
                  onDeleteEntry={handleDeleteRecentAnalysis}
                  onClearAll={handleClearRecentAnalyses}
                  onBackToAnalyzer={() => setActiveNav("new-analysis")}
                />
              ) : activeNav === "documentation" ? (
                <DocumentationPage
                  onBackToAnalyzer={() => setActiveNav("new-analysis")}
                />
              ) : activeNav === "settings" ? (
                <SettingsPage
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onResetSettings={handleResetSettings}
                  onBackToAnalyzer={() => setActiveNav("new-analysis")}
                />
              ) : (
                <>
                  {fileError && (
                    <div className="border-b border-border-subtle bg-bg-surface px-3.5 py-2 lg:px-4">
                      <div
                        role="alert"
                        className="flex items-center justify-between gap-2 border border-signal/55 bg-signal-soft px-3 py-1.5 text-xs text-signal"
                      >
                        <span className="flex items-center gap-2">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{fileError}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setFileError(null)}
                          className="cursor-pointer font-mono text-[10px] underline"
                        >
                          DISMISS
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Mobile Editor / Results Switcher (replaces cramped split on small viewports) */}
                  <div className="flex border-b border-border-subtle bg-bg-surface lg:hidden">
                    <button
                      type="button"
                      onClick={() => setMobilePane("editor")}
                      className={`flex-1 cursor-pointer border-b-2 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] ${
                        mobilePane === "editor"
                          ? "border-accent text-accent"
                          : "border-transparent text-text-secondary"
                      }`}
                    >
                      01 // EDITOR
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobilePane("results")}
                      className={`flex-1 cursor-pointer border-b-2 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] ${
                        mobilePane === "results"
                          ? "border-accent text-accent"
                          : "border-transparent text-text-secondary"
                      }`}
                    >
                      02 // RESULTS{analysisResult ? ` (${analysisResult.issues.length})` : ""}
                    </button>
                  </div>

                  {/* Main Asymmetric Workstation */}
                  <main className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden px-3.5 py-2.5 lg:px-4 lg:py-3">
                    <div className="shrink-0 w-full min-w-0">
                      <WorkspaceOverview
                        history={recentAnalyses}
                        onSelectSample={handleLoadSample}
                      />
                    </div>

                    <div className="codelens-workspace flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
                      <div
                        className={`min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:flex lg:h-full ${
                          mobilePane === "editor" ? "flex" : "hidden"
                        }`}
                      >
                        <CodeEditor
                          ref={editorRef}
                          code={code}
                          fileName={fileName}
                          language={language}
                          languageLabel={activeLanguageOption.label}
                          monacoLanguage={monacoLanguage}
                          editorSettings={{
                            editorFontSize: settings.editorFontSize,
                            wordWrap: settings.wordWrap,
                            minimap: settings.minimap,
                            lineNumbers: settings.lineNumbers,
                          }}
                          highlightedIssues={highlightedIssues}
                          selectedIssueId={selectedIssueId}
                          isAnalyzing={isAnalyzing}
                          motionMode={effectiveMotion}
                          onChange={handleCodeChange}
                          onLanguageChange={handleLanguageChange}
                          onFileSelected={(file) => void handleFileSelected(file)}
                          onSelectSample={handleLoadSample}
                          onLoadExample={handleLoadExample}
                          onClearCode={handleClearCode}
                          onAnalyzeClick={() => void handleAnalyzeClick()}
                          onJumpToIssue={handleSelectIssue}
                        />
                      </div>

                      <div
                        className={`min-h-0 min-w-0 flex-col overflow-hidden lg:flex lg:h-full ${
                          mobilePane === "results" ? "flex flex-1" : "hidden"
                        }`}
                      >
                        <ResultsConsole
                          code={code}
                          fileName={fileName}
                          monacoLanguage={monacoLanguage}
                          fontSize={settings.editorFontSize}
                          hasCode={code.length > 0}
                          isAnalyzing={isAnalyzing}
                          analysisError={analysisError}
                          canRetry={canRetryAnalysis}
                          analysisResult={analysisResult}
                          selectedIssueId={selectedIssueId}
                          highlightsStale={Boolean(analysisResult && !decorationsActive)}
                          explainLevel={settings.explainLevel}
                          motionMode={effectiveMotion}
                          onSelectIssue={handleSelectIssue}
                          onRetryAnalyze={() => void handleAnalyzeClick()}
                          onExportMarkdown={handleExportMarkdown}
                          onApplyImprovedCode={handleApplyImprovedCode}
                        />
                      </div>
                    </div>
                  </main>
                </>
              )}
            </motion.div>
          </AnimatePresence>

          <TelemetryFooter
            healthStatus={healthStatus}
            modelName={backendModel}
            lastLatencyMs={lastLatencyMs}
            appState={appState}
          />
        </div>
      </div>

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        commands={paletteCommands}
        motionMode={effectiveMotion}
      />

      {/* Confirm Clear Code Modal */}
      {showClearConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-bg-base/80 p-4"
        >
          <div className="corner-brackets w-full max-w-sm border border-border-strong bg-bg-surface p-4">
            <h2
              id="clear-confirm-title"
              className="font-mono text-xs font-bold uppercase tracking-wider text-text-primary"
            >
              CLEAR SOURCE BUFFER?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">
              This will clear the current editor buffer and any active analysis findings.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="cursor-pointer rounded-[2px] border border-border-subtle bg-bg-base px-3 py-1.5 font-mono text-[11px] font-medium text-text-secondary hover:text-text-primary"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={performClearCode}
                className="cursor-pointer rounded-[2px] bg-signal px-3 py-1.5 font-mono text-[11px] font-bold text-bg-base"
              >
                CLEAR CODE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
