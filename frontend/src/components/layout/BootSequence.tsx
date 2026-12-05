import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { AnimationLevel } from "../../utils/settingsStorage";

export const BOOT_SESSION_KEY = "codelens.booted.v1";

interface BootSequenceProps {
  motionMode: AnimationLevel;
  onComplete: () => void;
}

const BOOT_LINES = [
  "FAIZANLENS SYSTEM INITIALIZING",
  "EDITOR ENGINE ........ READY",
  "ANALYSIS CORE ........ READY",
  "SECURITY MODULE ...... READY",
  "WORKSPACE ............ ONLINE",
] as const;

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/._";

function scrambleLine(target: string, revealRatio: number): string {
  const revealedCount = Math.floor(target.length * revealRatio);
  let out = "";
  for (let i = 0; i < target.length; i += 1) {
    const ch = target[i];
    if (i < revealedCount || ch === " " || ch === ".") {
      out += ch;
    } else {
      out += SCRAMBLE_CHARS[(i * 7 + Math.floor(revealRatio * 29)) % SCRAMBLE_CHARS.length];
    }
  }
  return out;
}

export function BootSequence({ motionMode, onComplete }: BootSequenceProps) {
  const [step, setStep] = useState(0);
  const [subProgress, setSubProgress] = useState(0);

  useEffect(() => {
    if (motionMode === "off") {
      onComplete();
      return;
    }

    const stepDurationMs = motionMode === "reduced" ? 160 : 320;
    const tickMs = 40;
    let currentLine = 0;
    let elapsedInLine = 0;

    const timer = window.setInterval(() => {
      elapsedInLine += tickMs;
      const ratio = Math.min(1, elapsedInLine / stepDurationMs);
      setStep(currentLine);
      setSubProgress(ratio);

      if (elapsedInLine >= stepDurationMs) {
        currentLine += 1;
        elapsedInLine = 0;
        if (currentLine >= BOOT_LINES.length) {
          window.clearInterval(timer);
          window.setTimeout(onComplete, motionMode === "reduced" ? 120 : 260);
        }
      }
    }, tickMs);

    const handleSkipKey = () => {
      window.clearInterval(timer);
      onComplete();
    };

    window.addEventListener("keydown", handleSkipKey, { once: true });

    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", handleSkipKey);
    };
  }, [motionMode, onComplete]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="FaizanLens boot sequence"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: motionMode === "full" ? 0.25 : 0.1 }}
      onClick={onComplete}
      className="forensic-grid-bg fixed inset-0 z-50 flex cursor-pointer items-center justify-center p-6"
    >
      <div className="corner-brackets w-full max-w-lg border border-border-strong bg-bg-surface p-6">
        <div className="flex items-center justify-between border-b border-border-subtle pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-block h-2.5 w-2.5 bg-accent" aria-hidden="true" />
            <span className="font-display text-sm font-bold tracking-[0.18em] text-text-primary">
              FAIZANLENS
            </span>
          </div>
          <span className="font-mono text-[10px] tracking-[0.16em] text-text-muted">
            LOCAL WORKSTATION INIT
          </span>
        </div>

        <div className="mt-4 space-y-2 font-mono text-xs">
          {BOOT_LINES.map((line, index) => {
            if (index > step) {
              return null;
            }
            const isActive = index === step;
            const rendered =
              isActive && motionMode === "full"
                ? scrambleLine(line, subProgress)
                : line;
            const isLast = index === BOOT_LINES.length - 1;

            return (
              <div
                key={line}
                className={`flex items-center gap-2 ${
                  isLast ? "text-accent font-medium" : "text-text-primary"
                }`}
              >
                <span className="text-accent">&gt;</span>
                <span>{rendered}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-border-subtle pt-3 font-mono text-[10px] tracking-[0.14em] text-text-muted">
          <span>SESSION CHECK // COSMETIC</span>
          <span>CLICK OR PRESS ANY KEY TO SKIP</span>
        </div>
      </div>
    </motion.div>
  );
}
