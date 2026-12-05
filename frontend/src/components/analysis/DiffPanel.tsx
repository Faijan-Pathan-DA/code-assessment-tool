import { useState } from "react";
import { DiffEditor } from "@monaco-editor/react";
import { Check, Copy, Download, GitCompare, Wand2 } from "lucide-react";
import { downloadTextFile } from "../../utils/reportExport";
import {
  CODELENS_FORENSIC_THEME,
  registerForensicTheme,
} from "../../utils/monacoTheme";

interface DiffPanelProps {
  originalCode: string;
  improvedCode: string | null | undefined;
  fileName: string;
  monacoLanguage: string;
  fontSize: number;
  onApplyImprovedCode: (nextCode: string) => void;
}

export function DiffPanel({
  originalCode,
  improvedCode,
  fileName,
  monacoLanguage,
  fontSize,
  onApplyImprovedCode,
}: DiffPanelProps) {
  const [copied, setCopied] = useState(false);

  if (!improvedCode || !improvedCode.trim()) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center border border-border-subtle bg-bg-base px-4 py-10 text-center">
        <GitCompare className="mb-2.5 h-5 w-5 text-text-muted" />
        <p className="font-mono text-xs font-medium text-text-primary">
          NO WHOLE-FILE DIFF AVAILABLE
        </p>
        <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-text-secondary">
          Run a Deep Audit or Refactor scan (or an assessment with code changes) to inspect a full improved version.
        </p>
      </div>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(improvedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const dotIndex = fileName.lastIndexOf(".");
    const outName =
      dotIndex > 0
        ? `${fileName.slice(0, dotIndex)}.improved${fileName.slice(dotIndex)}`
        : `${fileName}.improved.txt`;
    downloadTextFile(outName, improvedCode, "text/plain;charset=utf-8");
  };

  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border border-border-subtle bg-bg-base p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border-subtle bg-bg-surface px-2 py-1 font-mono text-[10px] font-medium text-text-primary transition-colors hover:border-border-strong hover:text-accent"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-accent" />
                <span className="text-accent">COPIED</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>COPY</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border-subtle bg-bg-surface px-2 py-1 font-mono text-[10px] font-medium text-text-primary transition-colors hover:border-border-strong"
          >
            <Download className="h-3 w-3 text-text-secondary" />
            <span>DOWNLOAD</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onApplyImprovedCode(improvedCode)}
          title="Replace editor source with improved code and clear stale highlights"
          className="inline-flex cursor-pointer items-center gap-1 rounded-[2px] bg-accent px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.08em] text-accent-ink transition-colors hover:bg-accent-hover"
        >
          <Wand2 className="h-3 w-3" />
          <span>APPLY FIX TO EDITOR</span>
        </button>
      </div>

      <div className="h-[320px] min-h-[260px] flex-1 overflow-hidden border border-border-subtle bg-bg-base">
        <DiffEditor
          height="100%"
          language={monacoLanguage}
          original={originalCode}
          modified={improvedCode}
          theme={CODELENS_FORENSIC_THEME}
          beforeMount={registerForensicTheme}
          loading={
            <div className="flex h-full items-center justify-center bg-bg-base font-mono text-xs text-text-secondary">
              LOADING DIFF ENGINE...
            </div>
          }
          options={{
            readOnly: true,
            renderSideBySide: false,
            minimap: { enabled: false },
            fontFamily:
              '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: Math.max(11, fontSize - 1),
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>
    </div>
  );
}
