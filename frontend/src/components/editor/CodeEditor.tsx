import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";
import type * as monacoEditor from "monaco-editor";
import { motion } from "framer-motion";
import {
  Eraser,
  FileCode2,
  Loader2,
  Play,
  Terminal,
  Upload,
} from "lucide-react";
import type { AnalysisIssue } from "../../types/analysis";
import {
  ALLOWED_FILE_EXTENSIONS,
  type SupportedLanguageId,
} from "../../types/editor";
import type { SampleSnippet } from "../../types/samples";
import { updatePanelSpotlight } from "../../utils/motion";
import {
  buildMonacoDecorations,
  resolveSafeLineRange,
} from "../../utils/monacoDecorations";
import {
  CODELENS_FORENSIC_THEME,
  registerForensicTheme,
} from "../../utils/monacoTheme";
import type { AnimationLevel, AppSettings } from "../../utils/settingsStorage";
import { LanguageSelector } from "./LanguageSelector";
import { SampleSelector } from "./SampleSelector";
import { SeverityHeatstrip } from "./SeverityHeatstrip";

export interface CodeEditorHandle {
  focusAndRevealLines: (lineStart: number | null, lineEnd: number | null) => void;
}

export type EditorPreferences = Pick<
  AppSettings,
  "editorFontSize" | "wordWrap" | "minimap" | "lineNumbers"
>;

interface CodeEditorProps {
  code: string;
  fileName: string;
  language: SupportedLanguageId;
  languageLabel: string;
  monacoLanguage: string;
  editorSettings: EditorPreferences;
  highlightedIssues: readonly AnalysisIssue[];
  selectedIssueId: string | null;
  isAnalyzing: boolean;
  motionMode: AnimationLevel;
  onChange: (value: string) => void;
  onLanguageChange: (language: SupportedLanguageId) => void;
  onFileSelected: (file: File) => void;
  onSelectSample: (sample: SampleSnippet) => void;
  onLoadExample: () => void;
  onClearCode: () => void;
  onAnalyzeClick: () => void;
  onJumpToIssue: (issue: AnalysisIssue) => void;
}

const SCAN_MESSAGES = [
  "PARSING SOURCE",
  "INSPECTING CONTROL FLOW",
  "CHECKING SECURITY PATTERNS",
  "EVALUATING CODE QUALITY",
] as const;

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(
  function CodeEditor(
    {
      code,
      fileName,
      language,
      languageLabel,
      monacoLanguage,
      editorSettings,
      highlightedIssues,
      selectedIssueId,
      isAnalyzing,
      motionMode,
      onChange,
      onLanguageChange,
      onFileSelected,
      onSelectSample,
      onLoadExample,
      onClearCode,
      onAnalyzeClick,
      onJumpToIssue,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const editorRef = useRef<monacoEditor.editor.IStandaloneCodeEditor | null>(
      null,
    );
    const monacoRef = useRef<Monaco | null>(null);
    const decorationsRef =
      useRef<monacoEditor.editor.IEditorDecorationsCollection | null>(null);

    const [isDraggingFile, setIsDraggingFile] = useState(false);
    const [scanMessageIndex, setScanMessageIndex] = useState(0);

    useEffect(() => {
      if (!isAnalyzing) {
        setScanMessageIndex(0);
        return;
      }
      const timer = window.setInterval(() => {
        setScanMessageIndex((prev) => (prev + 1) % SCAN_MESSAGES.length);
      }, 1500);
      return () => window.clearInterval(timer);
    }, [isAnalyzing]);

    const syncDecorations = useCallback(() => {
      const editor = editorRef.current;
      const monaco = monacoRef.current;
      const collection = decorationsRef.current;
      if (!editor || !monaco || !collection) {
        return;
      }

      const model = editor.getModel();
      if (!model || model.getValueLength() === 0 || highlightedIssues.length === 0) {
        collection.clear();
        return;
      }

      const decorations = buildMonacoDecorations(
        highlightedIssues,
        selectedIssueId,
        model.getLineCount(),
        monaco.editor.OverviewRulerLane.Center,
        monaco.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
      );

      collection.set(decorations);
    }, [highlightedIssues, selectedIssueId]);

    const handleEditorMount: OnMount = (editor, monaco) => {
      editorRef.current = editor;
      monacoRef.current = monaco;
      decorationsRef.current = editor.createDecorationsCollection();
      syncDecorations();
    };

    useEffect(() => {
      syncDecorations();
    }, [syncDecorations, code]);

    useEffect(() => {
      return () => {
        decorationsRef.current?.clear();
      };
    }, []);

    useImperativeHandle(ref, () => ({
      focusAndRevealLines(lineStart: number | null, lineEnd: number | null) {
        const editor = editorRef.current;
        const monaco = monacoRef.current;
        if (!editor || !monaco) {
          return;
        }

        const model = editor.getModel();
        if (!model || model.getValueLength() === 0) {
          return;
        }

        const safeRange = resolveSafeLineRange(
          lineStart,
          lineEnd,
          model.getLineCount(),
        );
        if (!safeRange) {
          return;
        }

        containerRef.current?.scrollIntoView({
          behavior: motionMode === "off" ? "auto" : "smooth",
          block: "nearest",
        });

        const maxColumn = model.getLineMaxColumn(safeRange.end);
        const targetRange = new monaco.Range(
          safeRange.start,
          1,
          safeRange.end,
          maxColumn,
        );

        editor.focus();
        editor.setPosition({ lineNumber: safeRange.start, column: 1 });
        editor.revealRangeInCenter(
          targetRange,
          motionMode === "off"
            ? monaco.editor.ScrollType.Immediate
            : monaco.editor.ScrollType.Smooth,
        );
      },
    }));

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        onFileSelected(file);
      }
      event.target.value = "";
    };

    const handleDragOver = (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      if (!isDraggingFile) {
        setIsDraggingFile(true);
      }
    };

    const handleDragLeave = (event: DragEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node)) {
        setIsDraggingFile(false);
      }
    };

    const handleDrop = (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      setIsDraggingFile(false);
      const file = event.dataTransfer.files?.[0];
      if (file) {
        onFileSelected(file);
      }
    };

    const totalLines = code ? code.split(/\r\n|\r|\n/).length : 1;

    return (
      <section
        ref={containerRef}
        aria-label="Source code editor"
        onMouseMove={updatePanelSpotlight}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className="corner-brackets panel-spotlight flex min-h-0 flex-1 flex-col border border-border-subtle bg-bg-surface"
      >
        {/* Editor Toolbar */}
        <div className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated/80 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <FileCode2
              className="h-3.5 w-3.5 shrink-0 text-accent"
              strokeWidth={1.75}
            />
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-text-muted hidden sm:inline">
              // SOURCE
            </span>
            <span className="truncate font-mono text-xs font-medium text-text-primary">
              {fileName}
            </span>
            <span className="rounded-[2px] border border-border-subtle bg-bg-base px-1.5 py-0.5 font-mono text-[10px] uppercase text-text-secondary">
              {languageLabel}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <LanguageSelector value={language} onChange={onLanguageChange} />

            <SampleSelector onSelectSample={onSelectSample} />

            <button
              type="button"
              onClick={onLoadExample}
              title="Load default Python example snippet"
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-border-subtle bg-bg-base px-2 font-mono text-[11px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
            >
              <Terminal className="h-3 w-3 text-accent" />
              <span className="hidden xl:inline">Example</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept={ALLOWED_FILE_EXTENSIONS.join(",")}
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload source file"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload local source file (or drag and drop)"
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-2 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-border-strong"
            >
              <Upload className="h-3 w-3 text-text-secondary" />
              <span className="hidden sm:inline">Upload</span>
            </button>

            <button
              type="button"
              onClick={onClearCode}
              disabled={!code.length}
              title="Clear editor buffer"
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-2 font-mono text-[11px] font-medium text-text-secondary transition-colors hover:border-signal/60 hover:text-signal disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Eraser className="h-3 w-3" />
              <span className="hidden sm:inline">Clear</span>
            </button>

            <motion.button
              type="button"
              onClick={onAnalyzeClick}
              disabled={isAnalyzing}
              aria-busy={isAnalyzing}
              title="Analyze submitted code (Ctrl+Enter)"
              whileHover={motionMode === "full" && !isAnalyzing ? { y: -1 } : undefined}
              whileTap={motionMode === "full" && !isAnalyzing ? { scale: 0.98 } : undefined}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-2.5 font-mono text-[11px] font-bold tracking-[0.1em] text-accent-ink transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>SCANNING</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 fill-current" />
                  <span>ANALYZE</span>
                  <kbd className="hidden border border-accent-ink/30 bg-accent-ink/10 px-1 py-0.5 text-[9px] font-semibold md:inline">
                    CTRL+↵
                  </kbd>
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Monaco Canvas + Heatstrip */}
        <div className="relative z-10 flex min-h-0 flex-1 bg-bg-base">
          <div className="relative min-h-0 min-w-0 flex-1">
            {code.length === 0 && (
              <div
                className={`pointer-events-none absolute top-4 z-10 font-mono text-[13px] text-text-muted ${
                  editorSettings.lineNumbers ? "inset-x-14" : "inset-x-6"
                }`}
              >
                Paste code, drag &amp; drop a file, or pick from Samples...
              </div>
            )}

            <Editor
              height="100%"
              language={monacoLanguage}
              value={code}
              theme={CODELENS_FORENSIC_THEME}
              beforeMount={registerForensicTheme}
              onMount={handleEditorMount}
              onChange={(value) => onChange(value ?? "")}
              loading={
                <div className="flex h-full items-center justify-center bg-bg-base font-mono text-xs text-text-secondary">
                  INITIALIZING EDITOR...
                </div>
              }
              options={{
                minimap: { enabled: editorSettings.minimap },
                lineNumbers: editorSettings.lineNumbers ? "on" : "off",
                fontFamily:
                  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                fontSize: editorSettings.editorFontSize,
                lineHeight: Math.round(editorSettings.editorFontSize * 1.6),
                padding: { top: 14, bottom: 14 },
                scrollBeyondLastLine: false,
                smoothScrolling: motionMode !== "off",
                tabSize: 4,
                automaticLayout: true,
                renderLineHighlight: "line",
                overviewRulerBorder: false,
                hideCursorInOverviewRuler: true,
                wordWrap: editorSettings.wordWrap ? "on" : "off",
              }}
            />

            {/* Cosmetic Scan Overlay while Analyzing */}
            {isAnalyzing && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 overflow-hidden bg-bg-base/25"
              >
                {motionMode !== "off" && (
                  <motion.div
                    initial={{ y: "-10%" }}
                    animate={{ y: "105%" }}
                    transition={{
                      repeat: Infinity,
                      duration: motionMode === "reduced" ? 2.6 : 1.7,
                      ease: "linear",
                    }}
                    className="h-10 w-full border-t border-accent bg-gradient-to-b from-accent/15 to-transparent"
                  />
                )}
                <div className="absolute bottom-3 left-3 flex items-center gap-2 border border-accent-tone bg-bg-surface/95 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-accent">
                  <span className="inline-block h-1.5 w-1.5 bg-accent" />
                  <span>{SCAN_MESSAGES[scanMessageIndex]}...</span>
                </div>
              </div>
            )}

            {/* Drag and Drop Overlay */}
            {isDraggingFile && (
              <div className="pointer-events-none absolute inset-2 z-30 flex items-center justify-center border border-dashed border-accent bg-bg-surface/90 font-mono text-xs tracking-[0.14em] text-accent">
                DROP SOURCE FILE TO LOAD INTO BUFFER
              </div>
            )}
          </div>

          <SeverityHeatstrip
            totalLines={totalLines}
            issues={highlightedIssues}
            selectedIssueId={selectedIssueId}
            onJumpToIssue={onJumpToIssue}
          />
        </div>
      </section>
    );
  },
);
