import { useState } from "react";
import { Check, Copy, FlaskConical } from "lucide-react";
import type { SuggestedTestCase } from "../../types/analysis";

interface TestsPanelProps {
  tests: readonly SuggestedTestCase[] | null | undefined;
}

function TestCaseCard({ testCase }: { testCase: SuggestedTestCase }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(testCase.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="border border-border-subtle bg-bg-base p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate font-mono text-xs font-semibold text-accent">
            {testCase.name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            {testCase.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[2px] border border-border-subtle bg-bg-surface px-2 py-1 font-mono text-[10px] font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-accent"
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
      </div>

      <pre className="mt-2.5 overflow-x-auto border border-border-subtle bg-bg-surface p-2.5 font-mono text-[11px] leading-relaxed text-text-primary">
        <code>{testCase.code}</code>
      </pre>
    </article>
  );
}

export function TestsPanel({ tests }: TestsPanelProps) {
  if (!tests || tests.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center border border-border-subtle bg-bg-base px-4 py-10 text-center">
        <FlaskConical className="mb-2.5 h-5 w-5 text-text-muted" />
        <p className="font-mono text-xs font-medium text-text-primary">
          NO SUGGESTED TESTS AVAILABLE
        </p>
        <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-text-secondary">
          Run a Deep Audit analysis to generate suggested unit tests for your code. Tests are never auto-executed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {tests.map((testCase, idx) => (
        <TestCaseCard key={`${testCase.name}-${idx}`} testCase={testCase} />
      ))}
    </div>
  );
}
