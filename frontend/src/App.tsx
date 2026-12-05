import { useState } from "react";
import { AlertCircle, Info } from "lucide-react";
import { AnalysisPanel } from "./components/analysis/AnalysisPanel";
import { CodeEditor } from "./components/editor/CodeEditor";
import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";
import { requestCodeAnalysis } from "./services/api";
import type { AnalysisResponseData } from "./types/analysis";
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

const MAX_CODE_BYTES = 100 * 1024; // 100 KB submission limit (matches backend)
const MAX_LOCAL_FILE_BYTES = 512 * 1024; // 512 KB local editor guard

const NAV_NOTICES: Record<Exclude<NavSectionId, "new-analysis">, string> = {
  "recent-analyses":
    "Recent Analyses will appear here once analysis history is implemented.",
  documentation:
    "Documentation will be available in a future phase.",
  settings:
    "Analysis and editor preferences will be configurable in a future phase.",
};

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSectionId>("new-analysis");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [language, setLanguage] = useState<SupportedLanguageId>("python");
  const [monacoLanguage, setMonacoLanguage] = useState<string>("python");
  const [fileName, setFileName] = useState<string>(
    getLanguageOption("python").defaultFileName,
  );
  const [code, setCode] = useState<string>("");

  const [fileError, setFileError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [canRetryAnalysis, setCanRetryAnalysis] = useState(false);
  const [analysisResult, setAnalysisResult] =
    useState<AnalysisResponseData | null>(null);

  const activeLanguageOption = getLanguageOption(language);

  const handleLanguageChange = (nextLanguage: SupportedLanguageId) => {
    const option = getLanguageOption(nextLanguage);
    setLanguage(nextLanguage);
    setMonacoLanguage(option.monacoLanguage);
    setFileName(option.defaultFileName);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
  };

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
      setActiveNav("new-analysis");
    } catch {
      setFileError(`Unable to read "${file.name}". Please check file permissions.`);
    }
  };

  const handleClearCode = () => {
    setCode("");
    setFileName(activeLanguageOption.defaultFileName);
    setMonacoLanguage(activeLanguageOption.monacoLanguage);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setAnalysisResult(null);
  };

  const handleLoadExample = () => {
    setLanguage("python");
    setMonacoLanguage("python");
    setFileName(PYTHON_SAMPLE_FILENAME);
    setCode(PYTHON_SAMPLE_CODE);
    setFileError(null);
    setAnalysisError(null);
    setCanRetryAnalysis(false);
    setAnalysisResult(null);
    setActiveNav("new-analysis");
  };

  const handleAnalyzeClick = async () => {
    if (isAnalyzing) {
      return;
    }

    if (!code.trim()) {
      setAnalysisError(
        "Please enter or upload source code before running an analysis.",
      );
      setCanRetryAnalysis(false);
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

    setIsAnalyzing(true);
    setAnalysisError(null);
    setCanRetryAnalysis(false);

    try {
      const outcome = await requestCodeAnalysis({ code, language });
      if (outcome.ok) {
        setAnalysisResult(outcome.data);
      } else {
        setAnalysisError(outcome.error);
        setCanRetryAnalysis(outcome.retryable);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-bg-main text-ink-primary lg:h-screen lg:overflow-hidden">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          language={language}
          onLanguageChange={handleLanguageChange}
          onFileSelected={(file) => void handleFileSelected(file)}
          onClearCode={handleClearCode}
          hasCode={code.length > 0}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        {/* Contextual non-deceptive notice for unimplemented nav items or file upload errors */}
        {(activeNav !== "new-analysis" || fileError) && (
          <div className="space-y-2 border-b border-border bg-surface px-4 py-2.5 lg:px-5">
            {activeNav !== "new-analysis" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-surface-subtle px-3 py-2 text-xs text-ink-primary">
                <span className="flex items-center gap-2">
                  <Info className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <span>{NAV_NOTICES[activeNav]}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveNav("new-analysis")}
                  className="cursor-pointer font-medium text-accent hover:text-accent-hover"
                >
                  Return to New Analysis
                </button>
              </div>
            )}

            {fileError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-[4px] border border-semantic-error/35 bg-[#FDF3F3] px-3 py-2 text-xs text-semantic-error"
              >
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{fileError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFileError(null)}
                  className="cursor-pointer font-medium underline"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        )}

        {/* Main Workspace: Editor + Right Analysis Panel */}
        <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col p-3.5 lg:p-4">
            <CodeEditor
              code={code}
              fileName={fileName}
              languageLabel={activeLanguageOption.label}
              monacoLanguage={monacoLanguage}
              onChange={setCode}
              onLoadExample={handleLoadExample}
            />
          </div>

          <AnalysisPanel
            hasCode={code.length > 0}
            isAnalyzing={isAnalyzing}
            analysisError={analysisError}
            canRetry={canRetryAnalysis}
            analysisResult={analysisResult}
            onAnalyzeClick={() => void handleAnalyzeClick()}
          />
        </main>
      </div>
    </div>
  );
}
