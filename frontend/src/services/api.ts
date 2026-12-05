import axios from "axios";
import type { AnalysisResponseData } from "../types/analysis";
import type { SupportedLanguageId } from "../types/editor";

export interface AnalyzeRequestPayload {
  code: string;
  language: SupportedLanguageId;
}

export type AnalyzeOutcome =
  | { ok: true; data: AnalysisResponseData }
  | { ok: false; error: string; retryable: boolean };

interface ApiErrorResponse {
  detail?: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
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

export async function requestCodeAnalysis(
  payload: AnalyzeRequestPayload,
): Promise<AnalyzeOutcome> {
  try {
    const response = await apiClient.post<AnalysisResponseData>(
      "/api/v1/analyze",
      payload,
    );
    return {
      ok: true,
      data: response.data,
    };
  } catch (error: unknown) {
    if (!axios.isAxiosError<ApiErrorResponse>(error)) {
      return {
        ok: false,
        error: "An unexpected error occurred while submitting code.",
        retryable: true,
      };
    }

    if (error.code === "ECONNABORTED") {
      return {
        ok: false,
        error:
          "The analysis request timed out while waiting for the server. Please retry.",
        retryable: true,
      };
    }

    if (!error.response) {
      return {
        ok: false,
        error:
          "Unable to connect to the CodeLens backend. Ensure the API server is running and retry.",
        retryable: true,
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
      };
    }

    if (status === 503) {
      return {
        ok: false,
        error:
          serverMessage ||
          "The AI analysis service is not configured on the server.",
        retryable: false,
      };
    }

    if (status === 504) {
      return {
        ok: false,
        error:
          serverMessage || "The AI analysis timed out. Please retry.",
        retryable: true,
      };
    }

    if (status === 422) {
      return {
        ok: false,
        error:
          serverMessage || "The submitted code or language failed validation.",
        retryable: false,
      };
    }

    if (status === 502 || status >= 500) {
      return {
        ok: false,
        error:
          serverMessage ||
          "The AI analysis service encountered a temporary error. Please retry.",
        retryable: true,
      };
    }

    return {
      ok: false,
      error:
        serverMessage ||
        `Request failed with status ${status}. Please try again.`,
      retryable: false,
    };
  }
}
