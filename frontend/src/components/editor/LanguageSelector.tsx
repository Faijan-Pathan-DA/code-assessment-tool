import { ChevronDown } from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguageId,
} from "../../types/editor";

interface LanguageSelectorProps {
  value: SupportedLanguageId;
  onChange: (language: SupportedLanguageId) => void;
}

export function LanguageSelector({ value, onChange }: LanguageSelectorProps) {
  return (
    <div className="relative inline-flex items-center">
      <label htmlFor="language-selector" className="sr-only">
        Programming language
      </label>
      <select
        id="language-selector"
        value={value}
        onChange={(event) => onChange(event.target.value as SupportedLanguageId)}
        title="Select programming language"
        className="h-7 cursor-pointer appearance-none rounded-[2px] border border-border-subtle bg-bg-base pl-2.5 pr-7 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-border-strong focus:border-accent"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.id} value={lang.id} className="bg-bg-surface text-text-primary">
            {lang.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-text-secondary"
        aria-hidden="true"
      />
    </div>
  );
}
