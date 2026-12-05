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
        className="h-8 cursor-pointer appearance-none rounded-[4px] border border-border bg-surface pl-2.5 pr-7 text-xs font-medium text-ink-primary transition-colors hover:bg-surface-subtle focus:border-accent"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.id} value={lang.id}>
            {lang.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-ink-secondary"
        aria-hidden="true"
      />
    </div>
  );
}

