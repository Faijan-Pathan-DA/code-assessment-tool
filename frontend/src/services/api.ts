import axios from "axios";
import type { SupportedLanguageId } from "../types/editor";

export interface AnalyzeRequestPayload {
  code: string;
  language: SupportedLanguageId;
}

export interface AnalysisNotice {
  kind: "info" | "error";
  message: string;
}

interface ApiErrorResponse {
  detail?: string;
  status?: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function requestCodeAnalysis(
  payload: AnalyzeRequestPayload,
): Promise<AnalysisNotice> {
  try {
    await apiClient.post("/api/v1/analyze", payload);
    return {
      kind: "info",
      message: "Request completed.",
    };
  } catch (error: unknown) {
    if (!axios.isAxiosError<ApiErrorResponse>(error)) {
      return {
        kind: "error",
        message: "An unexpected error occurred while submitting code.",
      };
    }

    if (!error.response) {
      return {
        kind: "error",
        message:
          "Unable to connect to the CodeLens backend. Ensure the API server is running and try again.",
      };
    }

    const { status, data } = error.response;

    if (status === 501) {
      return {
        kind: "info",
        message:
          "Backend connected, but the AI analysis engine is coming in the next development phase.",
      };
    }

    if (status === 422) {
      return {
        kind: "error",
        message:
          data?.detail || "The submitted code or language failed validation.",
      };
    }

    return {
      kind: "error",
      message:
        data?.detail ||
        `Request failed with status ${status}. Please try again.`,
    };
  }
}
