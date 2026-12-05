import { useEffect, useState, type MouseEvent } from "react";
import type { AnimationLevel } from "./settingsStorage.ts";

export function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReduced(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return prefersReduced;
}

export function resolveEffectiveMotion(
  animationLevel: AnimationLevel,
  prefersReduced: boolean,
): AnimationLevel {
  if (animationLevel === "off") {
    return "off";
  }
  if (prefersReduced || animationLevel === "reduced") {
    return "reduced";
  }
  return "full";
}

export function updatePanelSpotlight(event: MouseEvent<HTMLElement>): void {
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  target.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
  target.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
}
