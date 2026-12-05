import { useState } from "react";
import { ArrowLeft, Check, ChevronDown, RotateCcw, Settings } from "lucide-react";
import {
  SUPPORTED_LANGUAGES,
  type SupportedLanguageId,
} from "../../types/editor";
import {
  ACCENT_INTENSITIES,
  ANIMATION_LEVELS,
  EDITOR_FONT_SIZES,
  EXPLAIN_LEVELS,
  type AccentIntensity,
  type AnimationLevel,
  type AppSettings,
  type EditorFontSize,
} from "../../utils/settingsStorage";

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetSettings: () => void;
  onBackToAnalyzer: () => void;
}

interface ToggleSwitchProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleSwitch({ id, label, checked, onChange }: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-[2px] border transition-colors ${
        checked
          ? "border-accent bg-accent"
          : "border-border-strong bg-bg-base"
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-[1px] transition-transform ${
          checked
            ? "translate-x-4 bg-accent-ink"
            : "translate-x-0.5 bg-text-secondary"
        }`}
      />
    </button>
  );
}

export function SettingsPage({
  settings,
  onUpdateSettings,
  onResetSettings,
  onBackToAnalyzer,
}: SettingsPageProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleConfirmReset = () => {
    onResetSettings();
    setConfirmingReset(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2200);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-4 pb-10 lg:p-6 lg:pb-12">
      <div className="mx-auto max-w-3xl space-y-4">
        {/* Top Intro */}
        <section className="corner-brackets border border-border-subtle bg-bg-surface p-4 lg:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-accent-tone bg-bg-elevated text-accent">
                <Settings className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold tracking-[0.06em] text-text-primary">
                  SYSTEM SETTINGS
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Preferences persist locally in your browser and take effect immediately across the workstation.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onBackToAnalyzer}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-elevated px-3 py-1.5 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-accent-tone hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>ANALYZER</span>
            </button>
          </div>
        </section>

        {/* Editor Preferences */}
        <section
          aria-labelledby="editor-prefs-heading"
          className="border border-border-subtle bg-bg-surface"
        >
          <div className="border-b border-border-subtle px-4 py-2.5 lg:px-5">
            <h3
              id="editor-prefs-heading"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-text-secondary"
            >
              // EDITOR PREFERENCES
            </h3>
          </div>

          <div className="divide-y divide-border-subtle px-4 lg:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <label
                  htmlFor="setting-font-size"
                  className="block text-xs font-medium text-text-primary"
                >
                  Editor Font Size
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Adjusts typography size inside Monaco code and diff editors.
                </p>
              </div>

              <div className="relative inline-flex items-center">
                <select
                  id="setting-font-size"
                  value={settings.editorFontSize}
                  onChange={(event) =>
                    onUpdateSettings({
                      editorFontSize: Number(
                        event.target.value,
                      ) as EditorFontSize,
                    })
                  }
                  className="h-8 cursor-pointer appearance-none rounded-[2px] border border-border-subtle bg-bg-base pl-2.5 pr-7 font-mono text-xs font-medium text-text-primary hover:border-border-strong focus:border-accent"
                >
                  {EDITOR_FONT_SIZES.map((size) => (
                    <option key={size} value={size} className="bg-bg-surface">
                      {size}px
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <label
                  htmlFor="setting-word-wrap"
                  className="block text-xs font-medium text-text-primary"
                >
                  Word Wrap
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Wrap long source lines within the editor viewport.
                </p>
              </div>
              <ToggleSwitch
                id="setting-word-wrap"
                label="Word Wrap"
                checked={settings.wordWrap}
                onChange={(wordWrap) => onUpdateSettings({ wordWrap })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <label
                  htmlFor="setting-minimap"
                  className="block text-xs font-medium text-text-primary"
                >
                  Minimap
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Display Monaco&apos;s condensed code overview strip.
                </p>
              </div>
              <ToggleSwitch
                id="setting-minimap"
                label="Minimap"
                checked={settings.minimap}
                onChange={(minimap) => onUpdateSettings({ minimap })}
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <label
                  htmlFor="setting-line-numbers"
                  className="block text-xs font-medium text-text-primary"
                >
                  Line Numbers
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Display 1-indexed line numbers in the editor gutter.
                </p>
              </div>
              <ToggleSwitch
                id="setting-line-numbers"
                label="Line Numbers"
                checked={settings.lineNumbers}
                onChange={(lineNumbers) => onUpdateSettings({ lineNumbers })}
              />
            </div>
          </div>
        </section>

        {/* General Preferences */}
        <section
          aria-labelledby="general-prefs-heading"
          className="border border-border-subtle bg-bg-surface"
        >
          <div className="border-b border-border-subtle px-4 py-2.5 lg:px-5">
            <h3
              id="general-prefs-heading"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-text-secondary"
            >
              // GENERAL PREFERENCES
            </h3>
          </div>

          <div className="divide-y divide-border-subtle px-4 lg:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <label
                  htmlFor="setting-default-language"
                  className="block text-xs font-medium text-text-primary"
                >
                  Default Programming Language
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Pre-selected language when initializing an empty buffer.
                </p>
              </div>

              <div className="relative inline-flex items-center">
                <select
                  id="setting-default-language"
                  value={settings.defaultLanguage}
                  onChange={(event) =>
                    onUpdateSettings({
                      defaultLanguage: event.target.value as SupportedLanguageId,
                    })
                  }
                  className="h-8 cursor-pointer appearance-none rounded-[2px] border border-border-subtle bg-bg-base pl-2.5 pr-7 font-mono text-xs font-medium text-text-primary hover:border-border-strong focus:border-accent"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.id} value={lang.id} className="bg-bg-surface">
                      {lang.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-text-secondary"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <span className="block text-xs font-medium text-text-primary">
                  Explanation Level
                </span>
                <p className="mt-0.5 text-xs text-text-secondary">
                  BEGINNER gives plain-English WHAT / WHY / HOW steps; STANDARD keeps concise technical notes.
                </p>
              </div>

              <div
                role="group"
                aria-label="Explanation level preference"
                className="flex border border-border-subtle bg-bg-base p-0.5"
              >
                {EXPLAIN_LEVELS.map((option) => {
                  const active = settings.explainLevel === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateSettings({ explainLevel: option })}
                      className={`cursor-pointer rounded-[1px] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                        active
                          ? "bg-accent text-accent-ink font-bold"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <label
                  htmlFor="setting-confirm-clear"
                  className="block text-xs font-medium text-text-primary"
                >
                  Confirm Before Clearing Code
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Require confirmation before clearing non-empty editor buffers.
                </p>
              </div>
              <ToggleSwitch
                id="setting-confirm-clear"
                label="Confirm Before Clearing Code"
                checked={settings.confirmBeforeClear}
                onChange={(confirmBeforeClear) =>
                  onUpdateSettings({ confirmBeforeClear })
                }
              />
            </div>
          </div>
        </section>

        {/* Interface & Telemetry Aesthetics */}
        <section
          aria-labelledby="interface-prefs-heading"
          className="border border-border-subtle bg-bg-surface"
        >
          <div className="border-b border-border-subtle px-4 py-2.5 lg:px-5">
            <h3
              id="interface-prefs-heading"
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-text-secondary"
            >
              // INTERFACE &amp; MOTION
            </h3>
          </div>

          <div className="divide-y divide-border-subtle px-4 lg:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <span className="block text-xs font-medium text-text-primary">
                  Accent Intensity
                </span>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Controls lime accent surface and border emphasis across panels.
                </p>
              </div>

              <div
                role="group"
                aria-label="Accent intensity"
                className="flex border border-border-subtle bg-bg-base p-0.5"
              >
                {ACCENT_INTENSITIES.map((option) => {
                  const active = settings.accentIntensity === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateSettings({ accentIntensity: option as AccentIntensity })
                      }
                      className={`cursor-pointer rounded-[1px] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                        active
                          ? "bg-accent text-accent-ink font-bold"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-3.5">
              <div>
                <span className="block text-xs font-medium text-text-primary">
                  Animation Level
                </span>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Controls boot sequence, scan beam, score gauge, and panel transitions.
                </p>
              </div>

              <div
                role="group"
                aria-label="Animation level"
                className="flex border border-border-subtle bg-bg-base p-0.5"
              >
                {ANIMATION_LEVELS.map((option) => {
                  const active = settings.animationLevel === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateSettings({ animationLevel: option as AnimationLevel })
                      }
                      className={`cursor-pointer rounded-[1px] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                        active
                          ? "bg-accent text-accent-ink font-bold"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <label
                  htmlFor="setting-grain"
                  className="block text-xs font-medium text-text-primary"
                >
                  Grain Effect
                </label>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Subtle film grain texture overlay over the lab backdrop.
                </p>
              </div>
              <ToggleSwitch
                id="setting-grain"
                label="Grain Effect"
                checked={settings.grainEffect}
                onChange={(grainEffect) => onUpdateSettings({ grainEffect })}
              />
            </div>
          </div>
        </section>

        {/* Reset Settings */}
        <section
          aria-labelledby="reset-prefs-heading"
          className="border border-border-subtle bg-bg-surface p-4 lg:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3
                id="reset-prefs-heading"
                className="text-xs font-semibold text-text-primary"
              >
                Reset Settings
              </h3>
              <p className="mt-0.5 text-xs text-text-secondary">
                Restore all editor, general, and visual preferences to defaults.
              </p>
            </div>

            {!confirmingReset ? (
              <div className="flex items-center gap-2.5">
                {resetDone && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-accent">
                    <Check className="h-3.5 w-3.5" />
                    <span>DEFAULTS RESTORED</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-border-subtle bg-bg-base px-3 py-1.5 font-mono text-[11px] font-medium text-text-primary transition-colors hover:border-signal/60 hover:text-signal"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>RESET TO DEFAULTS</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-medium text-text-primary">
                  RESTORE DEFAULTS?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="cursor-pointer rounded-[2px] border border-border-subtle bg-bg-base px-2.5 py-1 font-mono text-[10px] text-text-secondary hover:text-text-primary"
                >
                  CANCEL
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="cursor-pointer rounded-[2px] bg-signal px-2.5 py-1 font-mono text-[10px] font-bold text-bg-base"
                >
                  CONFIRM RESET
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
