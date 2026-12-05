import Editor, { type Monaco } from "@monaco-editor/react";
import { FileCode2, Sparkles } from "lucide-react";

interface CodeEditorProps {
  code: string;
  fileName: string;
  languageLabel: string;
  monacoLanguage: string;
  onChange: (value: string) => void;
  onLoadExample: () => void;
}

const CODELENS_THEME_NAME = "codelens-light";

function registerCodeLensTheme(monaco: Monaco): void {
  monaco.editor.defineTheme(CODELENS_THEME_NAME, {
    base: "vs",
    inherit: true,
    rules: [
      { token: "", foreground: "242424", background: "F8F8F6" },
      { token: "comment", foreground: "777773", fontStyle: "italic" },
      { token: "keyword", foreground: "B66632", fontStyle: "bold" },
      { token: "string", foreground: "27865C" },
      { token: "number", foreground: "9E6B1E" },
      { token: "type", foreground: "7A5230" },
      { token: "identifier", foreground: "242424" },
      { token: "delimiter", foreground: "5C5C57" },
    ],
    colors: {
      "editor.background": "#F8F8F6",
      "editor.foreground": "#242424",
      "editorLineNumber.foreground": "#A3A19B",
      "editorLineNumber.activeForeground": "#242424",
      "editor.lineHighlightBackground": "#F1F0EC",
      "editor.lineHighlightBorder": "#E7E5E0",
      "editor.selectionBackground": "#C8753D33",
      "editor.inactiveSelectionBackground": "#C8753D1F",
      "editorCursor.foreground": "#C8753D",
      "editorGutter.background": "#F8F8F6",
      "editorIndentGuide.background1": "#E7E5E0",
      "editorIndentGuide.activeBackground1": "#D0CDC5",
      "editorBracketMatch.background": "#F1F0EC",
      "editorBracketMatch.border": "#C8753D",
    },
  });
}

export function CodeEditor({
  code,
  fileName,
  languageLabel,
  monacoLanguage,
  onChange,
  onLoadExample,
}: CodeEditorProps) {
  return (
    <section
      aria-label="Source code editor"
      className="flex min-h-0 flex-1 flex-col rounded-[4px] border border-border bg-surface"
    >
      {/* Editor Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle/60 px-3.5 py-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileCode2
            className="h-4 w-4 shrink-0 text-ink-secondary"
            strokeWidth={1.75}
          />
          <span className="truncate font-mono text-xs font-medium text-ink-primary">
            {fileName}
          </span>
          <span className="rounded-[3px] border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-secondary">
            {languageLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={onLoadExample}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink-primary transition-colors hover:border-accent/50 hover:text-accent"
        >
          <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.75} />
          <span>Load Example</span>
        </button>
      </div>

      {/* Monaco Canvas */}
      <div className="relative h-[420px] min-h-[360px] flex-1 bg-bg-main lg:h-auto">
        {code.length === 0 && (
          <div className="pointer-events-none absolute inset-x-14 top-4 z-10 font-mono text-[13px] text-ink-muted">
            Paste source code here, upload a file, or click &ldquo;Load Example&rdquo;...
          </div>
        )}

        <Editor
          height="100%"
          language={monacoLanguage}
          value={code}
          theme={CODELENS_THEME_NAME}
          beforeMount={registerCodeLensTheme}
          onChange={(value) => onChange(value ?? "")}
          loading={
            <div className="flex h-full items-center justify-center bg-bg-main text-xs text-ink-secondary">
              Loading editor...
            </div>
          }
          options={{
            minimap: { enabled: false },
            lineNumbers: "on",
            fontFamily:
              '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: 13,
            lineHeight: 21,
            padding: { top: 14, bottom: 14 },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            tabSize: 4,
            automaticLayout: true,
            renderLineHighlight: "line",
            overviewRulerBorder: false,
            hideCursorInOverviewRuler: true,
            wordWrap: "off",
          }}
        />
      </div>
    </section>
  );
}

