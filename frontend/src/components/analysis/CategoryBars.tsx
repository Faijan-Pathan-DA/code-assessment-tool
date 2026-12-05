import { motion } from "framer-motion";
import type { CategoryScores } from "../../types/analysis";
import type { AnimationLevel } from "../../utils/settingsStorage";
import { InfoTooltip } from "../common/InfoTooltip";

interface CategoryBarsProps {
  scores: CategoryScores | null | undefined;
  motionMode: AnimationLevel;
}

const DIMENSIONS: readonly {
  key: keyof CategoryScores;
  label: string;
  techLabel: string;
}[] = [
  { key: "correctness", label: "Does it work?", techLabel: "Correctness" },
  { key: "security", label: "Is it safe?", techLabel: "Security" },
  { key: "performance", label: "Is it fast?", techLabel: "Performance" },
  { key: "readability", label: "Easy to read?", techLabel: "Readability" },
  { key: "maintainability", label: "Easy to change later?", techLabel: "Maintainability" },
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
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <h2
            id="category-scores-heading"
            className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-primary"
          >
            // SCORE BY AREA
          </h2>
          <span className="font-mono text-[9px] text-text-muted">
            Category Breakdown
          </span>
          <InfoTooltip
            label="Explain Score by Area"
            text="Shows scores across five areas: Does it work? (Correctness), Is it safe? (Security), Is it fast? (Performance), Easy to read? (Readability), and Easy to change later? (Maintainability)."
            align="left"
          />
        </div>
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
              <div className="flex items-baseline justify-between gap-2">
                <span className="flex flex-wrap items-baseline gap-1.5">
                  <span className="text-[11px] font-medium text-text-primary">
                    {dim.label}
                  </span>
                  <span className="font-mono text-[9px] text-text-muted">
                    {dim.techLabel}
                  </span>
                </span>
                <span
                  className={`font-mono text-[11px] ${
                    val !== null ? "text-text-primary font-medium" : "text-text-muted"
                  }`}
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
