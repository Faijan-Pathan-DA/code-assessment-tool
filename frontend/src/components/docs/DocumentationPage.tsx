import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, ShieldAlert } from "lucide-react";

interface DocumentationPageProps {
  onBackToAnalyzer: () => void;
}

const LANGUAGES_LIST = [
  { name: "Python", extensions: ".py", notes: "Includes sample snippets and syntax/security checks." },
  {
    name: "JavaScript",
    extensions: ".js, .jsx, .ts, .tsx",
    notes: "TypeScript files retain TS syntax highlighting in Monaco.",
  },
  { name: "C", extensions: ".c, .h", notes: "Buffer, pointer, and memory-safety checks." },
  { name: "C++", extensions: ".cpp, .hpp", notes: "RAII, bounds, and undefined-behavior checks." },
  { name: "Java", extensions: ".java", notes: "Resource disposal, NPE, and injection checks." },
  { name: "C#", extensions: ".cs", notes: "Nullability, disposal, and security checks." },
] as const;

const ISSUE_TYPES = [
  {
    name: "Syntax Error",
    code: "syntax_error",
    description:
      "Invalid syntax, missing delimiters, indentation errors, or structural issues preventing clean parsing.",
  },
  {
    name: "Bug",
    code: "bug",
    description:
      "Logical mistakes, faulty conditions, null/undefined dereferences, division by zero, or edge-case failures.",
  },
  {
    name: "Security",
    code: "security",
    description:
      "Potential vulnerabilities such as SQL/command injection, hardcoded credentials, XSS, or unsafe memory/API usage.",
  },
  {
    name: "Suggestion",
    code: "suggestion",
    description:
      "Opportunities to improve readability, maintainability, error handling, performance, or idiomatic structure.",
  },
] as const;

const SEVERITY_LEVELS = [
  {
    label: "FIX NOW (Critical)",
    badgeClass: "border-sev-critical/50 bg-sev-critical/15 text-sev-critical",
    highlight: "Red-orange error line & gutter marker",
    description:
      "Severe flaws such as exploitable security vulnerabilities or defects likely to cause immediate failure.",
  },
  {
    label: "IMPORTANT (High)",
    badgeClass: "border-sev-high/50 bg-sev-high/15 text-sev-high",
    highlight: "Red-orange error line & gutter marker",
    description:
      "Significant bugs, syntax errors, or high-risk weaknesses that should be resolved before shipping.",
  },
  {
    label: "SHOULD FIX (Medium)",
    badgeClass: "border-sev-medium/50 bg-sev-medium/15 text-sev-medium",
    highlight: "Amber warning line & gutter marker",
    description:
      "Moderate reliability, edge-case, or defensive-coding concerns that warrant attention.",
  },
  {
    label: "NICE TO FIX (Low)",
    badgeClass: "border-sev-low/45 bg-accent-soft text-sev-low",
    highlight: "Muted neutral line & gutter marker",
    description:
      "Minor maintainability, clarity, or stylistic improvements with limited runtime impact.",
  },
  {
    label: "TIP (Info)",
    badgeClass: "border-border-strong bg-bg-elevated text-text-secondary",
    highlight: "Muted neutral line & gutter marker",
    description:
      "Contextual observations or optional notes where broader project context may apply.",
  },
] as const;

const SECTIONS = [
  { id: "overview", label: "01 // Overview" },
  { id: "getting-started", label: "02 // Getting Started" },
  { id: "supported-languages", label: "03 // Supported Languages" },
  { id: "understanding-results", label: "04 // Analysis Results" },
  { id: "issue-types", label: "05 // Issue Types" },
  { id: "severity-levels", label: "06 // Severity Levels" },
  { id: "code-improvements", label: "07 // Code Improvements" },
  { id: "privacy-security", label: "08 // Privacy & Security" },
  { id: "limitations", label: "09 // Limitations" },
] as const;

export function DocumentationPage({ onBackToAnalyzer }: DocumentationPageProps) {
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = scrollContainerRef.current;
    if (!root || typeof IntersectionObserver === "undefined") {
      return;
    }

    const targets = SECTIONS.map((s) => root.querySelector(`#${s.id}`)).filter(
      (el): el is Element => el !== null,
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        root,
        rootMargin: "-12% 0px -65% 0px",
        threshold: [0, 0.25, 0.5],
      },
    );

    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  const handleTocClick = (id: string) => {
    setActiveSection(id);
    const el = scrollContainerRef.current?.querySelector(`#${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div ref={scrollContainerRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 pb-10 lg:p-6 lg:pb-12">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 lg:flex-row lg:items-start">
        {/* Sticky Table of Contents */}
        <aside
          aria-label="Documentation table of contents"
          className="border border-border-subtle bg-bg-surface p-3 lg:sticky lg:top-0 lg:w-60 lg:shrink-0"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-2.5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-muted">
              // INDEX
            </span>
            <button
              type="button"
              onClick={onBackToAnalyzer}
              className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] font-medium text-accent hover:underline"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>ANALYZER</span>
            </button>
          </div>

          <nav className="mt-2.5 flex gap-1.5 overflow-x-auto lg:flex-col lg:gap-0.5 lg:overflow-visible">
            {SECTIONS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTocClick(item.id)}
                  className={`shrink-0 cursor-pointer rounded-[2px] border-l-2 px-2.5 py-1.5 text-left font-mono text-[11px] transition-colors ${
                    isActive
                      ? "border-accent bg-accent-soft text-accent font-semibold"
                      : "border-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Editorial Content */}
        <div className="min-w-0 flex-1 space-y-4">
          <section className="corner-brackets border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-accent-tone bg-bg-elevated text-accent">
                  <BookOpen className="h-4 w-4" strokeWidth={1.75} />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold tracking-[0.06em] text-text-primary">
                    FAIZANLENS DOCUMENTATION
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                    Technical reference for analyzing code, interpreting diagnostics, and reviewing suggested patches.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onBackToAnalyzer}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-elevated px-3 py-1.5 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-accent-tone hover:text-accent"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>RETURN TO ANALYZER</span>
              </button>
            </div>
          </section>

          <section id="overview" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              01 // Overview
            </h3>
            <p className="mt-2.5 text-xs leading-relaxed text-text-secondary">
              <strong className="font-semibold text-text-primary">FaizanLens</strong> (
              <span className="italic text-text-primary">Understand your code. Improve your craft.</span>) is an AI-powered forensic code assessment and improvement workstation. It helps developers inspect source files for syntax errors, logical bugs, potential security weaknesses, complexity characteristics, and maintainability improvements.
            </p>
          </section>

          <section id="getting-started" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              02 // Getting Started
            </h3>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-text-secondary">
              <li className="flex gap-2.5">
                <span className="font-mono font-bold text-accent">01.</span>
                <span>
                  <strong className="font-medium text-text-primary">Paste or load code:</strong>{" "}
                  Type directly in the Monaco editor, pick one of the 8 sample snippets from <code className="font-mono text-text-primary">Samples</code>, or drag and drop a source file onto the editor.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono font-bold text-accent">02.</span>
                <span>
                  <strong className="font-medium text-text-primary">Upload a source file:</strong>{" "}
                  Click <code className="font-mono text-text-primary">Upload</code> to read a local file in the browser. Language detection maps the extension automatically (submissions up to <span className="font-mono text-text-primary">100 KB</span> are accepted for analysis).
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono font-bold text-accent">03.</span>
                <span>
                  <strong className="font-medium text-text-primary">Select language &amp; mode:</strong>{" "}
                  Choose a programming language in the editor toolbar and an analysis mode (<code className="font-mono text-text-primary">QUICK SCAN</code>, <code className="font-mono text-text-primary">DEEP AUDIT</code>, <code className="font-mono text-text-primary">SECURITY</code>, or <code className="font-mono text-text-primary">REFACTOR</code>) in the command bar.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono font-bold text-accent">04.</span>
                <span>
                  <strong className="font-medium text-text-primary">Run analysis:</strong>{" "}
                  Click <code className="font-mono text-text-primary">ANALYZE</code> or press <kbd className="border border-border-strong bg-bg-base px-1 py-0.5 font-mono text-[10px] text-text-primary">CTRL+ENTER</kbd>. Use <kbd className="border border-border-strong bg-bg-base px-1 py-0.5 font-mono text-[10px] text-text-primary">CTRL+K</kbd> anytime for the command palette.
                </span>
              </li>
            </ol>
          </section>

          <section id="supported-languages" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              03 // Supported Languages
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {LANGUAGES_LIST.map((lang) => (
                <div
                  key={lang.name}
                  className="border border-border-subtle bg-bg-base p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-text-primary">
                      {lang.name}
                    </span>
                    <span className="font-mono text-[11px] text-accent">
                      {lang.extensions}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-text-secondary">
                    {lang.notes}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section id="understanding-results" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              04 // Understanding Analysis Results
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
              <div className="border border-border-subtle bg-bg-base p-3">
                <div className="font-mono text-xs font-semibold text-text-primary">
                  Overall Score &amp; Summary
                </div>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  An AI-estimated index from <span className="font-mono text-text-primary">0</span> to <span className="font-mono text-text-primary">100</span> with a letter grade (<span className="font-mono text-text-primary">S–F</span>), paired with Score by Area bars and a plain-English summary.
                </p>
              </div>
              <div className="border border-border-subtle bg-bg-base p-3">
                <div className="font-mono text-xs font-semibold text-text-primary">
                  Problem Count &amp; Speed / Memory
                </div>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Counters aggregate Urgent (Critical), Bugs, Safety (Security), and Tips (Suggestions). Speed (Time) and Memory (Space) complexity display when evaluated, or <span className="font-mono text-text-primary">Not evaluated</span> otherwise.
                </p>
              </div>
              <div className="border border-border-subtle bg-bg-base p-3">
                <div className="font-mono text-xs font-semibold text-text-primary">
                  Highlighted Problematic Lines &amp; Heatstrip
                </div>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Validated line numbers highlight directly inside Monaco and appear as clickable markers on the vertical severity heatstrip beside the editor.
                </p>
              </div>
              <div className="border border-border-subtle bg-bg-base p-3">
                <div className="font-mono text-xs font-semibold text-text-primary">
                  Findings, Diff &amp; Suggested Tests
                </div>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Click any line-linked finding to center the editor on that range. Use the <code className="font-mono text-text-primary">DIFF</code> tab to compare improved code and <code className="font-mono text-text-primary">TESTS</code> for suggested unit tests.
                </p>
              </div>
            </div>
          </section>

          <section id="issue-types" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              05 // Issue Types
            </h3>
            <div className="mt-3 divide-y divide-border-subtle border border-border-subtle bg-bg-base">
              {ISSUE_TYPES.map((item) => (
                <div
                  key={item.code}
                  className="flex flex-col gap-1 p-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <div className="flex shrink-0 items-center gap-2 sm:w-48">
                    <span className="text-xs font-semibold text-text-primary">
                      {item.name}
                    </span>
                    <code className="rounded-[2px] border border-border-subtle bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-accent">
                      {item.code}
                    </code>
                  </div>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section id="severity-levels" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              06 // Severity Levels
            </h3>
            <div className="mt-3 space-y-2">
              {SEVERITY_LEVELS.map((sev) => (
                <div
                  key={sev.label}
                  className="flex flex-col gap-1.5 border border-border-subtle bg-bg-base p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex shrink-0 items-center gap-2.5 sm:w-64">
                    <span
                      className={`rounded-[2px] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${sev.badgeClass}`}
                    >
                      {sev.label}
                    </span>
                    <span className="font-mono text-[10px] text-text-muted">
                      {sev.highlight}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    {sev.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section id="code-improvements" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              07 // Code Improvements
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-text-secondary">
              Each finding includes an explanation, a recommendation, and an optional <strong className="font-medium text-text-primary">PATCH SNIPPET</strong> with a <code className="font-mono text-text-primary">COPY</code> button. When whole-file improved code is returned, you can inspect the diff, download it, or apply it intentionally via <code className="font-mono text-text-primary">APPLY FIX TO EDITOR</code>. FaizanLens never alters your source code automatically.
            </p>
            <div className="mt-3 overflow-hidden border border-border-subtle bg-bg-base">
              <div className="border-b border-border-subtle bg-bg-elevated px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-text-muted">
                EXAMPLE // PARAMETERIZED QUERY PATCH (PYTHON)
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-text-primary">
                <code>{`cursor.execute("SELECT id, email FROM users WHERE username = ?", (username,))`}</code>
              </pre>
            </div>
          </section>

          <section id="privacy-security" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              08 // Privacy &amp; Security
            </h3>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-text-secondary">
              <li>
                <strong className="font-medium text-text-primary">Backend transmission:</strong>{" "}
                Code and selected language/mode are sent to the FastAPI backend, which forwards them to the Google Gemini API for static analysis.
              </li>
              <li>
                <strong className="font-medium text-text-primary">No code execution:</strong>{" "}
                Submitted code and generated tests are never executed (<code className="font-mono text-text-primary">eval()</code>/<code className="font-mono text-text-primary">exec()</code> are never used).
              </li>
              <li>
                <strong className="font-medium text-text-primary">No backend persistence or full-code logging:</strong>{" "}
                The FaizanLens server does not store submitted code in a database or log complete source code. Recent Analyses and Settings are stored locally in your browser&apos;s <code className="font-mono text-text-primary">localStorage</code>.
              </li>
              <li>
                <strong className="font-medium text-text-primary">Safe rendering:</strong>{" "}
                AI explanations and snippets render strictly as React text nodes, never executable HTML.
              </li>
            </ul>
          </section>

          <section id="limitations" className="scroll-mt-4 border border-border-subtle bg-bg-surface p-4 lg:p-5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-signal" strokeWidth={1.75} />
              <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-signal">
                09 // Limitations
              </h3>
            </div>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-text-secondary">
              <li>
                AI-generated scores and findings are heuristic estimates and may contain false positives or miss context spanning external files, dependencies, or runtime environments.
              </li>
              <li>
                Always review and verify suggested fixes before applying them to production systems.
              </li>
              <li>
                FaizanLens is an engineering assistant—not a replacement for unit/integration tests, compilers, static analyzers, or formal security audits.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
