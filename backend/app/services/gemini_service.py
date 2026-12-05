import json
import logging
import re
import time

from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types
import httpx
import httpx2
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.analysis import GeminiAnalysisDraft
from app.services.prompt_service import SYSTEM_INSTRUCTION

logger = logging.getLogger(__name__)

_FENCE_PATTERN = re.compile(r"^\s*```(?:json)?\s*(.*?)\s*```\s*$", re.DOTALL)
_SECRET_KEY_PARAM_RE = re.compile(r"([?&]key=)[^&\s\"']+", re.IGNORECASE)
_GOOGLE_API_KEY_RE = re.compile(r"AIza[0-9A-Za-z_-]{10,}")
_TRANSIENT_STATUS_CODES: frozenset[int] = frozenset({408, 429, 500, 502, 503, 504})
_TIMEOUT_STATUS_CODES: frozenset[int] = frozenset({408, 504})
_AUTH_STATUS_CODES: frozenset[int] = frozenset({401, 403})


class MissingApiKeyError(Exception):
    """Raised when GEMINI_API_KEY is missing or placeholder."""


class GeminiAuthError(Exception):
    """Raised when Gemini rejects the API key or credentials (permanent)."""


class GeminiPermanentRequestError(Exception):
    """Raised on non-transient 4xx Gemini API rejections (permanent)."""


class GeminiRateLimitError(Exception):
    """Raised when Gemini API returns HTTP 429 rate limit."""


class GeminiTimeoutError(Exception):
    """Raised when the Gemini API call times out."""


class GeminiUpstreamError(Exception):
    """Raised when Gemini API fails with an upstream error."""


class GeminiInvalidResponseError(Exception):
    """Raised when Gemini output is malformed JSON or fails schema validation."""


def _sanitize_error_value(value: object, api_key: str) -> str:
    """Serialize SDK error fields safely for logs without leaking API keys."""
    if value is None:
        return "None"
    if isinstance(value, (dict, list)):
        try:
            text = json.dumps(value, ensure_ascii=False, default=str)
        except TypeError:
            text = str(value)
    else:
        text = str(value)

    cleaned = text.strip()
    if api_key and len(api_key) >= 6:
        cleaned = cleaned.replace(api_key, "[REDACTED]")
    cleaned = _SECRET_KEY_PARAM_RE.sub(r"\1[REDACTED]", cleaned)
    cleaned = _GOOGLE_API_KEY_RE.sub("[REDACTED]", cleaned)
    return cleaned


def _strip_code_fences(raw_text: str) -> str:
    match = _FENCE_PATTERN.match(raw_text)
    if match:
        return match.group(1)
    return raw_text.strip()


def _is_placeholder_key(api_key: str) -> bool:
    lowered = api_key.strip().lower()
    return not lowered or lowered in {
        "your_api_key",
        "your_gemini_api_key_here",
        "changeme",
    }


def _resolve_thinking_level(
    model_name: str,
    requested_level: str,
) -> genai_types.ThinkingLevel:
    """Resolve ThinkingLevel safely for the target Gemini model."""
    normalized = requested_level.upper()
    # gemini-3.8-flash rejects MINIMAL; clamp to LOW if MINIMAL was requested for 3.8-flash.
    if "3.8-flash" in model_name.lower() and normalized == "MINIMAL":
        normalized = "LOW"
    return genai_types.ThinkingLevel(normalized)


def _build_generation_config(
    model_name: str,
    settings: Settings,
) -> genai_types.GenerateContentConfig:
    thinking_level = _resolve_thinking_level(model_name, settings.gemini_thinking_level)
    return genai_types.GenerateContentConfig(
        system_instruction=SYSTEM_INSTRUCTION,
        response_mime_type="application/json",
        response_schema=GeminiAnalysisDraft,
        max_output_tokens=settings.gemini_max_output_tokens,
        thinking_config=genai_types.ThinkingConfig(thinking_level=thinking_level),
    )


def _parse_gemini_response(response: object) -> GeminiAnalysisDraft:
    parsed = getattr(response, "parsed", None)
    if isinstance(parsed, GeminiAnalysisDraft):
        return parsed

    raw_text = getattr(response, "text", None)
    if not isinstance(raw_text, str) or not raw_text.strip():
        raise GeminiInvalidResponseError("The AI model returned an empty response.")

    cleaned = _strip_code_fences(raw_text)
    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        logger.warning("Gemini returned malformed JSON")
        raise GeminiInvalidResponseError(
            "The AI model returned malformed JSON output."
        ) from exc

    try:
        return GeminiAnalysisDraft.model_validate(data)
    except ValidationError as exc:
        logger.warning(
            "Gemini JSON failed schema validation: %d errors",
            len(exc.errors()),
        )
        raise GeminiInvalidResponseError(
            "The AI model response did not match the expected schema."
        ) from exc


def _map_api_error(exc: genai_errors.APIError) -> Exception:
    status_code = getattr(exc, "code", None)
    if status_code == 429:
        return GeminiRateLimitError(
            "The AI analysis service is temporarily rate-limited. Please wait and try again."
        )
    if status_code in _TIMEOUT_STATUS_CODES:
        return GeminiTimeoutError(
            "The AI analysis request timed out. Please try again."
        )
    if status_code in _AUTH_STATUS_CODES:
        return GeminiAuthError(
            "Gemini API authentication failed. Please check the server API key configuration."
        )
    if isinstance(status_code, int) and 400 <= status_code < 500 and status_code not in _TRANSIENT_STATUS_CODES:
        return GeminiPermanentRequestError(
            "The AI analysis service rejected the request configuration."
        )
    return GeminiUpstreamError(
        "The AI analysis service could not process this request right now."
    )


def _invoke_with_single_retry(
    client: genai.Client,
    model_name: str,
    prompt: str,
    settings: Settings,
) -> GeminiAnalysisDraft:
    """Execute Gemini request with at most 1 controlled retry on transient errors."""
    config = _build_generation_config(model_name, settings)
    max_retries = max(0, min(1, settings.gemini_max_retries))

    for attempt in range(max_retries + 1):
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=config,
            )
            return _parse_gemini_response(response)
        except (TimeoutError, httpx.TimeoutException, httpx2.TimeoutException) as exc:
            logger.warning(
                "Gemini timeout | model=%s | attempt=%d/%d | timeout_s=%d",
                model_name,
                attempt + 1,
                max_retries + 1,
                settings.gemini_timeout_s,
            )
            if attempt < max_retries:
                backoff_s = settings.gemini_retry_backoff_s * (2 ** attempt)
                time.sleep(backoff_s)
                continue
            raise GeminiTimeoutError(
                "The AI analysis request timed out. Please try again."
            ) from exc
        except genai_errors.APIError as exc:
            status_code = getattr(exc, "code", None)
            api_status = getattr(exc, "status", None)
            error_message = _sanitize_error_value(
                getattr(exc, "message", None),
                settings.gemini_api_key,
            )
            error_details = _sanitize_error_value(
                getattr(exc, "details", None),
                settings.gemini_api_key,
            )
            is_transient = status_code in _TRANSIENT_STATUS_CODES
            logger.warning(
                "Gemini APIError | model=%s | status_code=%s | api_status=%s | transient=%s | attempt=%d/%d | message=%s | details=%s",
                model_name,
                status_code,
                api_status,
                is_transient,
                attempt + 1,
                max_retries + 1,
                error_message,
                error_details,
            )
            if is_transient and attempt < max_retries:
                backoff_s = settings.gemini_retry_backoff_s * (2 ** attempt)
                time.sleep(backoff_s)
                continue
            raise _map_api_error(exc) from exc
        except (GeminiInvalidResponseError, GeminiAuthError, GeminiPermanentRequestError):
            # Do not retry malformed responses or permanent 4xx errors.
            raise
        except Exception as exc:
            logger.error("Unexpected Gemini client failure: %s", type(exc).__name__)
            raise GeminiUpstreamError(
                "Failed to communicate with the AI analysis service."
            ) from exc

    raise GeminiUpstreamError("Failed to communicate with the AI analysis service.")


def call_gemini_analysis(prompt: str, settings: Settings) -> GeminiAnalysisDraft:
    """Invoke Gemini structured output API with bounded timeout and single retry."""
    if _is_placeholder_key(settings.gemini_api_key):
        raise MissingApiKeyError(
            "Gemini API key is not configured on the server."
        )

    timeout_ms = settings.gemini_timeout_s * 1000
    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=genai_types.HttpOptions(timeout=timeout_ms),
    )

    try:
        return _invoke_with_single_retry(
            client=client,
            model_name=settings.gemini_model,
            prompt=prompt,
            settings=settings,
        )
    except (GeminiTimeoutError, GeminiRateLimitError, GeminiUpstreamError):
        fallback_model = settings.gemini_fallback_model.strip()
        if fallback_model and fallback_model != settings.gemini_model:
            logger.info(
                "Trying explicitly configured fallback model | fallback_model=%s",
                fallback_model,
            )
            return _invoke_with_single_retry(
                client=client,
                model_name=fallback_model,
                prompt=prompt,
                settings=settings,
            )
        raise
