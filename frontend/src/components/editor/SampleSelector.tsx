import { useEffect, useRef, useState } from "react";
import { ChevronDown, FlaskConical } from "lucide-react";
import { getLanguageOption } from "../../types/editor";
import { SAMPLE_SNIPPETS, type SampleSnippet } from "../../types/samples";

interface SampleSelectorProps {
  onSelectSample: (sample: SampleSnippet) => void;
}

export function SampleSelector({ onSelectSample }: SampleSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Load an intentionally flawed sample snippet"
        className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-2.5 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-border-strong hover:text-accent"
      >
        <FlaskConical className="h-3.5 w-3.5 text-accent" />
        <span>Samples</span>
        <ChevronDown className="h-3 w-3 text-text-secondary" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Sample code library"
          className="corner-brackets absolute left-0 top-full z-40 mt-1.5 w-[310px] max-w-[85vw] border border-border-strong bg-bg-surface p-1.5 sm:left-auto sm:right-0 sm:w-[360px]"
        >
          <div className="border-b border-border-subtle px-2 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-text-muted">
            // FORENSIC SAMPLE LAB (8)
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto pt-1">
            {SAMPLE_SNIPPETS.map((sample) => {
              const langLabel = getLanguageOption(sample.language).label;
              return (
                <button
                  key={sample.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectSample(sample);
                    setOpen(false);
                  }}
                  className="block w-full cursor-pointer rounded-[2px] border border-transparent bg-bg-base/60 p-2 text-left transition-colors hover:border-accent-tone hover:bg-bg-elevated"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-text-primary">
                      {sample.name}
                    </span>
                    <span className="rounded-[2px] border border-border-subtle bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-accent">
                      {langLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-text-secondary">
                    {sample.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {sample.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[2px] border border-border-subtle bg-bg-surface px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
