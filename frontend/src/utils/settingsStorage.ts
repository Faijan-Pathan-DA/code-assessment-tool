import type { ExplainLevel } from "../types/analysis.ts";
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguageId,
} from "../types/editor.ts";

export const SETTINGS_STORAGE_KEY = "codelens.settings.v1";

export const EXPLAIN_LEVELS = ["beginner", "standard"] as const;

export const EDITOR_FONT_SIZES = [12, 13, 14, 15, 16, 18] as const;
export type EditorFontSize = (typeof EDITOR_FONT_SIZES)[number];

export const ACCENT_INTENSITIES = ["subtle", "standard", "strong"] as const;
export type AccentIntensity = (typeof ACCENT_INTENSITIES)[number];

export const ANIMATION_LEVELS = ["full", "reduced", "off"] as const;
export type AnimationLevel = (typeof ANIMATION_LEVELS)[number];

export interface AppSettings {
  editorFontSize: EditorFontSize;
  wordWrap: boolean;
  minimap: boolean;
  lineNumbers: boolean;
  defaultLanguage: SupportedLanguageId;
  confirmBeforeClear: boolean;
  accentIntensity: AccentIntensity;
  animationLevel: AnimationLevel;
  grainEffect: boolean;
  explainLevel: ExplainLevel;
}

export const DEFAULT_SETTINGS: AppSettings = {
  editorFontSize: 13,
  wordWrap: false,
  minimap: false,
  lineNumbers: true,
  defaultLanguage: "python",
  confirmBeforeClear: false,
  accentIntensity: "standard",
  animationLevel: "full",
  grainEffect: true,
  explainLevel: "beginner",
};

function isValidFontSize(value: unknown): value is EditorFontSize {
  return (
    typeof value === "number" &&
    (EDITOR_FONT_SIZES as readonly number[]).includes(value)
  );
}

function isValidLanguageId(value: unknown): value is SupportedLanguageId {
  return (
    typeof value === "string" &&
    SUPPORTED_LANGUAGES.some((lang) => lang.id === value)
  );
}

function isValidAccentIntensity(value: unknown): value is AccentIntensity {
  return (
    typeof value === "string" &&
    (ACCENT_INTENSITIES as readonly string[]).includes(value)
  );
}

function isValidAnimationLevel(value: unknown): value is AnimationLevel {
  return (
    typeof value === "string" &&
    (ANIMATION_LEVELS as readonly string[]).includes(value)
  );
}

function isValidExplainLevel(value: unknown): value is ExplainLevel {
  return (
    typeof value === "string" &&
    (EXPLAIN_LEVELS as readonly string[]).includes(value)
  );
}

export function sanitizeSettings(raw: unknown): AppSettings {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_SETTINGS };
  }

  const candidate = raw as Record<string, unknown>;

  return {
    editorFontSize: isValidFontSize(candidate.editorFontSize)
      ? candidate.editorFontSize
      : DEFAULT_SETTINGS.editorFontSize,
    wordWrap:
      typeof candidate.wordWrap === "boolean"
        ? candidate.wordWrap
        : DEFAULT_SETTINGS.wordWrap,
    minimap:
      typeof candidate.minimap === "boolean"
        ? candidate.minimap
        : DEFAULT_SETTINGS.minimap,
    lineNumbers:
      typeof candidate.lineNumbers === "boolean"
        ? candidate.lineNumbers
        : DEFAULT_SETTINGS.lineNumbers,
    defaultLanguage: isValidLanguageId(candidate.defaultLanguage)
      ? candidate.defaultLanguage
      : DEFAULT_SETTINGS.defaultLanguage,
    confirmBeforeClear:
      typeof candidate.confirmBeforeClear === "boolean"
        ? candidate.confirmBeforeClear
        : DEFAULT_SETTINGS.confirmBeforeClear,
    accentIntensity: isValidAccentIntensity(candidate.accentIntensity)
      ? candidate.accentIntensity
      : DEFAULT_SETTINGS.accentIntensity,
    animationLevel: isValidAnimationLevel(candidate.animationLevel)
      ? candidate.animationLevel
      : DEFAULT_SETTINGS.animationLevel,
    grainEffect:
      typeof candidate.grainEffect === "boolean"
        ? candidate.grainEffect
        : DEFAULT_SETTINGS.grainEffect,
    explainLevel: isValidExplainLevel(candidate.explainLevel)
      ? candidate.explainLevel
      : DEFAULT_SETTINGS.explainLevel,
  };
}

export function loadSettings(): AppSettings {
  if (typeof window === "undefined") {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed: unknown = JSON.parse(raw);
    return sanitizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): AppSettings {
  const clean = sanitizeSettings(settings);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage quota or private-browsing errors cleanly
    }
  }
  return clean;
}
