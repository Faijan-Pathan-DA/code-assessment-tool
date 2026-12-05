import type { Monaco } from "@monaco-editor/react";

export const CODELENS_FORENSIC_THEME = "codelens-forensic";

export function registerForensicTheme(monaco: Monaco): void {
  monaco.editor.defineTheme(CODELENS_FORENSIC_THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "ECE8DC", background: "0A0B09" },
      { token: "comment", foreground: "5E6155", fontStyle: "italic" },
      { token: "keyword", foreground: "C6FF3D", fontStyle: "bold" },
      { token: "string", foreground: "D9C89E" },
      { token: "number", foreground: "FFC21F" },
      { token: "type", foreground: "FF9457" },
      { token: "identifier", foreground: "ECE8DC" },
      { token: "delimiter", foreground: "9A9A8A" },
      { token: "operator", foreground: "C6FF3D" },
    ],
    colors: {
      "editor.background": "#0A0B09",
      "editor.foreground": "#ECE8DC",
      "editorLineNumber.foreground": "#5E6155",
      "editorLineNumber.activeForeground": "#C6FF3D",
      "editor.lineHighlightBackground": "#181B15",
      "editor.lineHighlightBorder": "#2A2E25",
      "editor.selectionBackground": "#C6FF3D33",
      "editor.inactiveSelectionBackground": "#C6FF3D1C",
      "editorCursor.foreground": "#C6FF3D",
      "editorGutter.background": "#0A0B09",
      "editorIndentGuide.background1": "#1D2019",
      "editorIndentGuide.activeBackground1": "#444A3A",
      "editorBracketMatch.background": "#181B15",
      "editorBracketMatch.border": "#C6FF3D",
      "diffEditor.insertedTextBackground": "#C6FF3D1A",
      "diffEditor.insertedLineBackground": "#C6FF3D12",
      "diffEditor.removedTextBackground": "#FF5A1F22",
      "diffEditor.removedLineBackground": "#FF5A1F14",
      "scrollbarSlider.background": "#2A2E25AA",
      "scrollbarSlider.hoverBackground": "#444A3ACC",
      "scrollbarSlider.activeBackground": "#C6FF3DAA",
    },
  });
}
