import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Command, CornerDownLeft, Search, X } from "lucide-react";
import { motion } from "framer-motion";
import type { AnimationLevel } from "../../utils/settingsStorage";

export interface PaletteCommand {
  id: string;
  group: string;
  label: string;
  hint?: string;
  keywords?: string;
  disabled?: boolean;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  commands: readonly PaletteCommand[];
  motionMode: AnimationLevel;
}

function CommandPaletteDialog({
  onClose,
  commands,
  motionMode,
}: Omit<CommandPaletteProps, "open">) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return commands;
    }
    return commands.filter((cmd) => {
      const haystack = `${cmd.group} ${cmd.label} ${cmd.keywords ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [commands, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(timer);
  }, []);

  const clampedIndex =
    filtered.length === 0 ? -1 : Math.min(activeIndex, filtered.length - 1);

  const executeItem = (cmd: PaletteCommand | undefined) => {
    if (!cmd || cmd.disabled) {
      return;
    }
    onClose();
    cmd.action();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (filtered.length === 0) {
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      return;
    }
    if (event.key === "Enter" && clampedIndex >= 0) {
      event.preventDefault();
      executeItem(filtered[clampedIndex]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex items-start justify-center bg-bg-base/80 px-3 pt-14 sm:pt-24"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <motion.div
        initial={motionMode === "off" ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: motionMode === "full" ? 0.14 : 0.05 }}
        className="corner-brackets relative z-10 w-full max-w-xl border border-border-strong bg-bg-surface"
      >
        <div className="flex items-center gap-2.5 border-b border-border-subtle px-3.5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-accent" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Type a command, language, or mode..."
            aria-label="Search commands"
            className="w-full bg-transparent font-mono text-xs text-text-primary placeholder:text-text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="cursor-pointer rounded-[2px] border border-border-subtle p-1 text-text-secondary hover:border-border-strong hover:text-text-primary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          role="listbox"
          aria-label="Available commands"
          className="max-h-72 overflow-y-auto p-1.5"
        >
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center font-mono text-xs text-text-muted">
              NO MATCHING COMMANDS
            </div>
          ) : (
            filtered.map((cmd, index) => {
              const isSelected = index === clampedIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={cmd.disabled}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => executeItem(cmd)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[2px] px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    isSelected
                      ? "bg-accent-soft text-accent"
                      : "text-text-primary hover:bg-bg-elevated"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="w-20 shrink-0 font-mono text-[10px] uppercase tracking-wider text-text-muted">
                      {cmd.group}
                    </span>
                    <span className="truncate font-medium">{cmd.label}</span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-text-secondary">
                    {cmd.hint && <span>{cmd.hint}</span>}
                    {isSelected && <CornerDownLeft className="h-3 w-3 text-accent" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border-subtle bg-bg-base px-3.5 py-1.5 font-mono text-[10px] text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Command className="h-3 w-3 text-accent" />
            <span>ARROWS TO NAVIGATE</span>
          </span>
          <span>ENTER TO RUN // ESC TO CLOSE</span>
        </div>
      </motion.div>
    </div>
  );
}

export function CommandPalette({
  open,
  onClose,
  commands,
  motionMode,
}: CommandPaletteProps) {
  if (!open) {
    return null;
  }
  return (
    <CommandPaletteDialog
      onClose={onClose}
      commands={commands}
      motionMode={motionMode}
    />
  );
}
