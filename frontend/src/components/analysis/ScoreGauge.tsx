import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { computeScoreGrade } from "../../utils/reportExport";
import type { AnimationLevel } from "../../utils/settingsStorage";

interface ScoreGaugeProps {
  score: number | null;
  summary: string | null;
  motionMode: AnimationLevel;
}

function getScoreStrokeColor(score: number): string {
  if (score >= 80) return "#C6FF3D";
  if (score >= 55) return "#FFC21F";
  if (score >= 35) return "#FF5A1F";
  return "#FF2E3F";
}

function getScoreTextClass(score: number): string {
  if (score >= 80) return "text-accent";
  if (score >= 55) return "text-sev-medium";
  if (score >= 35) return "text-sev-high";
  return "text-sev-critical";
}

export function ScoreGauge({ score, summary, motionMode }: ScoreGaugeProps) {
  const hasScore = score !== null;
  const targetScore = hasScore ? Math.max(0, Math.min(100, score)) : 0;
  const [animatedScore, setAnimatedScore] = useState(targetScore);

  useEffect(() => {
    if (!hasScore || motionMode !== "full") {
      return;
    }

    let frame = 0;
    const duration = 550;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedScore(Math.round(eased * targetScore));
      if (t < 1) {
        frame = requestAnimationFrame(step);
      }
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [hasScore, targetScore, motionMode]);

  const displayScore =
    hasScore && motionMode === "full" ? animatedScore : targetScore;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const arcFraction = 0.75;
  const arcLength = circumference * arcFraction;
  const filledLength = hasScore ? arcLength * (targetScore / 100) : 0;
  const strokeColor = hasScore ? getScoreStrokeColor(targetScore) : "#2A2E25";
  const grade = hasScore ? computeScoreGrade(targetScore) : "—";

  return (
    <section
      aria-labelledby="quality-heading"
      className="border border-border-subtle bg-bg-surface p-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 84 84"
            className="h-20 w-20 -rotate-[225deg]"
            aria-hidden="true"
          >
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="#2A2E25"
              strokeWidth="6"
              strokeDasharray={`${arcLength} ${circumference}`}
              strokeLinecap="butt"
            />
            <motion.circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="6"
              strokeLinecap="butt"
              strokeDasharray={`${arcLength} ${circumference}`}
              initial={{ strokeDashoffset: arcLength }}
              animate={{ strokeDashoffset: arcLength - filledLength }}
              transition={{
                duration: motionMode === "full" ? 0.65 : motionMode === "reduced" ? 0.2 : 0,
                ease: "easeOut",
              }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pt-1">
            <span
              className={`font-mono text-lg font-bold leading-none ${
                hasScore ? getScoreTextClass(targetScore) : "text-text-muted"
              }`}
            >
              {hasScore ? displayScore : "--"}
            </span>
            <span className="mt-0.5 font-mono text-[9px] text-text-muted">
              /100
            </span>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="quality-heading"
              className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-text-secondary"
            >
              // QUALITY INDEX
            </h2>

            <motion.span
              key={hasScore ? `grade-${targetScore}-${grade}` : "grade-none"}
              initial={
                motionMode === "full" && hasScore
                  ? { scale: 1.35, opacity: 0 }
                  : false
              }
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: motionMode === "full" ? 0.24 : 0 }}
              aria-label={hasScore ? `Grade ${grade}` : "No grade yet"}
              className={`inline-flex h-6 min-w-6 items-center justify-center rounded-[2px] border px-1.5 font-display text-xs font-bold ${
                hasScore
                  ? `border-accent-tone bg-bg-elevated ${getScoreTextClass(targetScore)}`
                  : "border-border-subtle bg-bg-base text-text-muted"
              }`}
            >
              {grade}
            </motion.span>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
            {summary ?? "Run an analysis to evaluate quality, bugs, and security posture."}
          </p>
        </div>
      </div>
    </section>
  );
}
