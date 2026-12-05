export type SupportedLanguageId =
  | "python"
  | "javascript"
  | "c"
  | "cpp"
  | "java"
  | "csharp";

export type NavSectionId =
  | "new-analysis"
  | "recent-analyses"
  | "documentation"
  | "settings";

export interface LanguageOption {
  id: SupportedLanguageId;
  label: string;
  monacoLanguage: string;
  defaultFileName: string;
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  {
    id: "python",
    label: "Python",
    monacoLanguage: "python",
    defaultFileName: "main.py",
  },
  {
    id: "javascript",
    label: "JavaScript",
    monacoLanguage: "javascript",
    defaultFileName: "index.js",
  },
  {
    id: "c",
    label: "C",
    monacoLanguage: "c",
    defaultFileName: "main.c",
  },
  {
    id: "cpp",
    label: "C++",
    monacoLanguage: "cpp",
    defaultFileName: "main.cpp",
  },
  {
    id: "java",
    label: "Java",
    monacoLanguage: "java",
    defaultFileName: "Main.java",
  },
  {
    id: "csharp",
    label: "C#",
    monacoLanguage: "csharp",
    defaultFileName: "Program.cs",
  },
] as const;

export const ALLOWED_FILE_EXTENSIONS = [
  ".py",
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".c",
  ".cpp",
  ".h",
  ".hpp",
  ".java",
  ".cs",
] as const;

export interface ExtensionResolution {
  languageId: SupportedLanguageId;
  monacoLanguage: string;
}

const EXTENSION_MAP: Record<string, ExtensionResolution> = {
  ".py": { languageId: "python", monacoLanguage: "python" },
  ".js": { languageId: "javascript", monacoLanguage: "javascript" },
  ".jsx": { languageId: "javascript", monacoLanguage: "javascript" },
  ".ts": { languageId: "javascript", monacoLanguage: "typescript" },
  ".tsx": { languageId: "javascript", monacoLanguage: "typescript" },
  ".c": { languageId: "c", monacoLanguage: "c" },
  ".h": { languageId: "c", monacoLanguage: "c" },
  ".cpp": { languageId: "cpp", monacoLanguage: "cpp" },
  ".hpp": { languageId: "cpp", monacoLanguage: "cpp" },
  ".java": { languageId: "java", monacoLanguage: "java" },
  ".cs": { languageId: "csharp", monacoLanguage: "csharp" },
};

export function resolveLanguageFromFilename(
  filename: string,
): ExtensionResolution | null {
  const dotIndex = filename.lastIndexOf(".");
  if (dotIndex === -1) {
    return null;
  }
  const ext = filename.slice(dotIndex).toLowerCase();
  return EXTENSION_MAP[ext] ?? null;
}

export function getLanguageOption(id: SupportedLanguageId): LanguageOption {
  const found = SUPPORTED_LANGUAGES.find((lang) => lang.id === id);
  return found ?? SUPPORTED_LANGUAGES[0];
}

export const PYTHON_SAMPLE_FILENAME = "example.py";

export const PYTHON_SAMPLE_CODE = `def find_user_by_email(users: list[dict], target: str) -> dict | None:
    """Return the first user matching the normalized email address."""
    normalized = target.strip().lower()
    for user in users:
        email = user.get("email", "").strip().lower()
        if email == normalized:
            return user
    return None


def calculate_discount(price: float, percent: float) -> float:
    if price < 0 or not 0 <= percent <= 100:
        raise ValueError("Invalid price or discount percentage")
    return round(price * (1 - percent / 100), 2)
`;

