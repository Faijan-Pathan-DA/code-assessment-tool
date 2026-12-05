import type { SupportedLanguageId } from "./editor.ts";

export interface SampleSnippet {
  id: string;
  name: string;
  fileName: string;
  language: SupportedLanguageId;
  description: string;
  tags: readonly string[];
  code: string;
}

export const SAMPLE_SNIPPETS: readonly SampleSnippet[] = [
  {
    id: "py-sqli-secret",
    name: "SQL Injection & Secret",
    fileName: "auth_repo.py",
    language: "python",
    description: "Database query using string interpolation alongside a hardcoded token.",
    tags: ["hardcoded-credentials", "unsafe-input"],
    code: `import sqlite3

API_SIGNING_SECRET = "sk_live_demo_9918273645_placeholder"

def fetch_user_profile(db_path: str, username: str):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    query = f"SELECT id, email, role FROM users WHERE username = '{username}'"
    cursor.execute(query)
    return cursor.fetchone()
`,
  },
  {
    id: "js-xss-input",
    name: "DOM XSS & Input",
    fileName: "comment_banner.js",
    language: "javascript",
    description: "Renders unescaped user input directly into DOM HTML.",
    tags: ["unsafe-input", "security"],
    code: `export function renderWelcomeBanner(container, userInput) {
  if (!container) return;
  const displayName = userInput.name || "Guest";
  container.innerHTML = "<div class='banner'>Welcome back, " + displayName + "</div>";
}

export function mergePreferences(target, source) {
  for (const key in source) {
    target[key] = source[key];
  }
  return target;
}
`,
  },
  {
    id: "py-inefficient-loop",
    name: "O(n^2) Duplicate Scan",
    fileName: "dedupe.py",
    language: "python",
    description: "Quadratic membership lookup inside a nested loop with mutable default.",
    tags: ["inefficient-loop", "bug"],
    code: `def collect_unique_ids(records: list[dict], seen: list[str] = []) -> list[str]:
    result = []
    for item in records:
        uid = item["id"]
        is_duplicate = False
        for existing in seen:
            if existing == uid:
                is_duplicate = True
                break
        if not is_duplicate:
            seen.append(uid)
            result.append(uid)
    return result
`,
  },
  {
    id: "py-div-zero",
    name: "Division by Zero",
    fileName: "metrics.py",
    language: "python",
    description: "Computes averages and ratios without validating empty inputs or zero divisors.",
    tags: ["division-by-zero", "missing-validation"],
    code: `def calculate_conversion_rate(purchases: int, visits: int) -> float:
    return round((purchases / visits) * 100, 2)


def average_order_value(totals: list[float]) -> float:
    running_sum = 0.0
    for amount in totals:
        running_sum += amount
    return running_sum / len(totals)
`,
  },
  {
    id: "cpp-bounds",
    name: "Unchecked Buffer Copy",
    fileName: "packet.cpp",
    language: "cpp",
    description: "Fixed-size stack array indexed without bounds checks.",
    tags: ["missing-validation", "memory-safety"],
    code: `#include <cstring>
#include <iostream>

void storeTag(const char* inputTag) {
    char buffer[16];
    std::strcpy(buffer, inputTag);
    std::cout << "Tag: " << buffer << std::endl;
}

int readElement(const int* arr, int index) {
    return arr[index];
}
`,
  },
  {
    id: "java-error-handling",
    name: "Swallowed Exception",
    fileName: "ConfigLoader.java",
    language: "java",
    description: "Silently swallows exceptions and leaves file stream unclosed on error.",
    tags: ["poor-error-handling", "resource-leak"],
    code: `import java.io.BufferedReader;
import java.io.FileReader;

public class ConfigLoader {
    public String readFirstLine(String path) {
        try {
            BufferedReader reader = new BufferedReader(new FileReader(path));
            String line = reader.readLine();
            reader.close();
            return line;
        } catch (Exception e) {
            return "";
        }
    }
}
`,
  },
  {
    id: "cs-syntax-null",
    name: "Syntax & Null Risk",
    fileName: "UserFormatter.cs",
    language: "csharp",
    description: "Missing semicolon and unguarded null dereference on user object.",
    tags: ["syntax-error", "missing-validation"],
    code: `public class UserFormatter
{
    public string FormatEmail(string? email)
    {
        var trimmed = email.Trim()
        return trimmed.ToLowerInvariant();
    }
}
`,
  },
  {
    id: "js-readability",
    name: "Nested Readability",
    fileName: "orderDiscount.js",
    language: "javascript",
    description: "Deeply nested conditionals, magic numbers, and duplicated logic.",
    tags: ["poor-readability", "refactor"],
    code: `export function calc(u, o) {
  if (u != null) {
    if (o != null) {
      if (o.items && o.items.length > 0) {
        let t = 0;
        for (let i = 0; i < o.items.length; i++) {
          t = t + o.items[i].p * o.items[i].q;
        }
        if (u.tier == "gold") {
          return t - t * 0.15;
        } else {
          if (u.tier == "silver") {
            return t - t * 0.05;
          } else {
            return t;
          }
        }
      }
    }
  }
  return 0;
}
`,
  },
] as const;
