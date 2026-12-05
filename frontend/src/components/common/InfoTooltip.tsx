import { useId, useState } from "react";
import { HelpCircle } from "lucide-react";

interface InfoTooltipProps {
  label: string;
  text: string;
  align?: "left" | "right";
}

export function InfoTooltip({
  label,
  text,
  align = "right",
}: InfoTooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  const positionClass = align === "left" ? "left-0" : "right-0";

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            setOpen(false);
          }
        }}
        className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-[2px] text-text-muted transition-colors hover:text-accent focus:text-accent focus:outline-none focus:ring-1 focus:ring-accent"
      >
        <HelpCircle className="h-3 w-3" aria-hidden="true" />
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute top-full z-40 mt-1.5 w-56 rounded-[2px] border border-border-strong bg-bg-elevated p-2 font-sans text-[11px] font-normal leading-relaxed tracking-normal normal-case text-text-primary shadow-lg ${positionClass}`}
        >
          {text}
        </span>
      )}
    </span>
  );
}
