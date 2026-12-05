import axios from "axios";
import type { AnalysisMode, AnalysisResponseData, ExplainLevel } from "../types/analysis";
import type { SupportedLanguageId } from "../types/editor";

export interface AnalyzeRequestPayload {
  code: string;
  language: SupportedLanguageId;
  analysis_mode?: AnalysisMode;
  explain_level?: ExplainLevel;
}

export type AnalyzeOutcome =
  | { ok: true; data: AnalysisResponseData; latencyMs: number }
  | { ok: false; error: string; retryable: boolean; latencyMs: number };

export type HealthStatus = "online" | "waking" | "offline";

export interface HealthTelemetry {
  status: HealthStatus;
  model: string | null;
  version: string | null;
  latencyMs: number | null;
}

interface HealthApiResponse {
  status?: string;
  application?: string;
  model?: string;
  version?: string;
}

interface ApiErrorResponse {
  detail?: string;
}

const rawEnvApiUrl = import.meta.env.VITE_API_URL?.trim();
const API_BASE_URL = (
  rawEnvApiUrl || (import.meta.env.DEV ? "http://localhost:8000" : "")
).replace(/\/$/, "");

// Aligned with backend GEMINI_TIMEOUT_S (20s) * 2 max attempts + 1s backoff + overhead
const REQUEST_TIMEOUT_MS = 50000;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function checkBackendHealth(
  onWaking?: () => void,
  slowThresholdMs = 3000,
): Promise<HealthTelemetry> {
  if (!API_BASE_URL) {
    return {
      status: "offline",
      model: null,
      version: null,
      latencyMs: null,
    };
  }

  const startedAt = performance.now();
  const slowTimer = window.setTimeout(() => {
    onWaking?.();
  }, slowThresholdMs);

  try {
    const response = await apiClient.get<HealthApiResponse>("/api/health", {
      timeout: 10000,
    });
    const latencyMs = Math.round(performance.now() - startedAt);
    window.clearTimeout(slowTimer);

    const data = response.data;
    if (data?.status === "healthy") {
      return {
        status: "online",
        model: typeof data.model === "string" && data.model.trim() ? data.model : null,
        version: typeof data.version === "string" && data.version.trim() ? data.version : null,
        latencyMs,
      };
    }

    return {
      status: "offline",
      model: null,
      version: null,
      latencyMs,
    };
  } catch {
    window.clearTimeout(slowTimer);
    return {
      status: "offline",
      model: null,
      version: null,
      latencyMs: null,
    };
  }
}

export async function requestCodeAnalysis(
  payload: AnalyzeRequestPayload,
): Promise<AnalyzeOutcome> {
  if (!API_BASE_URL) {
    return {
      ok: false,
      error:
        "Backend API URL (VITE_API_URL) is not configured for this deployment.",
      retryable: false,
      latencyMs: 0,
    };
  }

  const startedAt = performance.now();

  try {
    const response = await apiClient.post<AnalysisResponseData>(
      "/api/v1/analyze",
      payload,
    );
    const latencyMs = Math.round(performance.now() - startedAt);
    return {
      ok: true,
      data: response.data,
      latencyMs,
    };
  } catch (error: unknown) {
    const latencyMs = Math.round(performance.now() - startedAt);

    if (!axios.isAxiosError<ApiErrorResponse>(error)) {
      return {
        ok: false,
        error: "An unexpected error occurred while submitting code.",
        retryable: true,
        latencyMs,
      };
    }

    if (error.code === "ECONNABORTED") {
      return {
        ok: false,
        error:
          "The analysis request timed out while waiting for the server. Please retry.",
        retryable: true,
        latencyMs,
      };
    }

    if (!error.response) {
      return {
        ok: false,
        error:
          "Unable to connect to the FaizanLens backend. Ensure the API server is running and retry.",
        retryable: true,
        latencyMs,
      };
    }

    const { status, data } = error.response;
    const serverMessage = data?.detail;

    if (status === 429) {
      return {
        ok: false,
        error:
          serverMessage ||
          "Rate limit reached on the AI service. Please wait a moment and retry.",
        retryable: true,
        latencyMs,
      };
    }

    if (status === 503) {
      return {
        ok: false,
        error:
          serverMessage ||
          "The AI analysis service is not configured on the server.",
        retryable: false,
        latencyMs,
      };
    }

    if (status === 504) {
      return {
        ok: false,
        error: serverMessage || "The AI analysis timed out. Please retry.",
        retryable: true,
        latencyMs,
      };
    }

    if (status === 422) {
      return {
        ok: false,
        error:
          serverMessage || "The submitted code or language failed validation.",
        retryable: false,
        latencyMs,
      };
    }

    if (status === 502 || status >= 500) {
      return {
        ok: false,
        error:
          serverMessage ||
          "The AI analysis service encountered a temporary error. Please retry.",
        retryable: true,
        latencyMs,
      };
    }

    return {
      ok: false,
      error:
        serverMessage ||
        `Request failed with status ${status}. Please try again.`,
      retryable: false,
      latencyMs,
    };
  }
}
