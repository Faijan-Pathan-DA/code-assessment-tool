import { motion } from "framer-motion";
import type { CategoryScores } from "../../types/analysis";
import type { AnimationLevel } from "../../utils/settingsStorage";

interface CategoryBarsProps {
  scores: CategoryScores | null | undefined;
  motionMode: AnimationLevel;
}

const DIMENSIONS: readonly { key: keyof CategoryScores; label: string }[] = [
  { key: "correctness", label: "CORRECTNESS" },
  { key: "security", label: "SECURITY" },
  { key: "performance", label: "PERFORMANCE" },
  { key: "readability", label: "READABILITY" },
  { key: "maintainability", label: "MAINTAINABILITY" },
];

function getBarColorClass(val: number): string {
  if (val >= 80) return "bg-accent";
  if (val >= 55) return "bg-sev-medium";
  return "bg-signal";
}

export function CategoryBars({ scores, motionMode }: CategoryBarsProps) {
  return (
    <section
      aria-labelledby="category-scores-heading"
      className="border border-border-subtle bg-bg-surface p-3"
    >
      <div className="flex items-center justify-between">
        <h2
          id="category-scores-heading"
          className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-secondary"
        >
          // CATEGORY BREAKDOWN
        </h2>
        {!scores && (
          <span className="font-mono text-[10px] text-text-muted">
            NOT AVAILABLE
          </span>
        )}
      </div>

      <div className="mt-2.5 space-y-2">
        {DIMENSIONS.map((dim, idx) => {
          const val = scores ? scores[dim.key] : null;
          return (
            <div key={dim.key} className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="tracking-[0.1em] text-text-secondary">
                  {dim.label}
                </span>
                <span
                  className={
                    val !== null ? "text-text-primary font-medium" : "text-text-muted"
                  }
                >
                  {val !== null ? `${val}` : "—"}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden bg-bg-base border border-border-subtle">
                {val !== null && (
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: val / 100 }}
                    transition={{
                      duration: motionMode === "full" ? 0.45 : motionMode === "reduced" ? 0.15 : 0,
                      delay: motionMode === "full" ? idx * 0.05 : 0,
                      ease: "easeOut",
                    }}
                    style={{ transformOrigin: "left center" }}
                    className={`h-full w-full ${getBarColorClass(val)}`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
