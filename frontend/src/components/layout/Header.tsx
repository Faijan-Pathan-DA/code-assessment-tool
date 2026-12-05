import { useRef, type ChangeEvent } from "react";
import { Eraser, Menu, Upload } from "lucide-react";
import {
  ALLOWED_FILE_EXTENSIONS,
  type SupportedLanguageId,
} from "../../types/editor";
import { LanguageSelector } from "../editor/LanguageSelector";

interface HeaderProps {
  language: SupportedLanguageId;
  onLanguageChange: (language: SupportedLanguageId) => void;
  onFileSelected: (file: File) => void;
  onClearCode: () => void;
  hasCode: boolean;
  onOpenMobileMenu: () => void;
}

export function Header({
  language,
  onLanguageChange,
  onFileSelected,
  onClearCode,
  hasCode,
  onOpenMobileMenu,
}: HeaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    // Reset input value so selecting the same file again still fires onChange
    event.target.value = "";
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3 lg:px-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border border-border bg-surface text-ink-primary hover:bg-surface-subtle lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <h1 className="text-[15px] font-semibold tracking-tight text-ink-primary leading-tight">
            Code Analysis
          </h1>
          <p className="text-xs text-ink-secondary">
            Review and improve your source code.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LanguageSelector value={language} onChange={onLanguageChange} />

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
          onClick={handleUploadClick}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle"
        >
          <Upload className="h-3.5 w-3.5 text-ink-secondary" />
          <span>Upload File</span>
        </button>

        <button
          type="button"
          onClick={onClearCode}
          disabled={!hasCode}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2.5 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Eraser className="h-3.5 w-3.5 text-ink-secondary" />
          <span>Clear Code</span>
        </button>
      </div>
    </header>
  );
}

