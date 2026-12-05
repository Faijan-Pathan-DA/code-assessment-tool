import logging

from app.core.config import Settings, get_settings
from app.schemas.analysis import (
    AnalysisIssue,
    AnalysisRequest,
    AnalysisResponse,
    GeminiIssueDraft,
    IssueSummaryCounts,
)
from app.services.gemini_service import call_gemini_analysis
from app.services.prompt_service import build_analysis_prompt

logger = logging.getLogger(__name__)


def _sanitize_line_range(
    line_start: int | None,
    line_end: int | None,
    total_lines: int,
) -> tuple[bool, int | None, int | None]:
    """Validate line references strictly against [1, total_lines].

    Returns (is_valid, sanitized_start, sanitized_end).
    Out-of-range or inverted line references are rejected rather than shifted.
    """
    if line_start is None and line_end is None:
        return True, None, None

    if line_start is None or line_end is None:
        anchor = line_start if line_start is not None else line_end
        if anchor is None or anchor < 1 or anchor > total_lines:
            return False, None, None
        return True, anchor, anchor

    if line_start < 1 or line_end < 1:
        return False, None, None
    if line_start > total_lines or line_end > total_lines:
        return False, None, None
    if line_end < line_start:
        return False, None, None

    return True, line_start, line_end


def _sanitize_issues(
    draft_issues: list[GeminiIssueDraft],
    total_lines: int,
) -> list[AnalysisIssue]:
    """Filter invalid line ranges, deduplicate, and assign deterministic IDs."""
    sanitized: list[AnalysisIssue] = []
    seen_keys: set[tuple[str, str, int | None, int | None]] = set()
    discarded_count = 0

    for item in draft_issues:
        is_valid, line_start, line_end = _sanitize_line_range(
            item.line_start,
            item.line_end,
            total_lines,
        )
        if not is_valid:
            discarded_count += 1
            continue

        title_clean = item.title.strip()
        dedup_key = (item.type, title_clean.lower(), line_start, line_end)
        if dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        corrected = (
            item.corrected_code.strip("\r\n")
            if isinstance(item.corrected_code, str) and item.corrected_code.strip()
            else None
        )

        sanitized.append(
            AnalysisIssue(
                id=f"issue_{len(sanitized) + 1}",
                type=item.type,
                severity=item.severity,
                title=title_clean,
                line_start=line_start,
                line_end=line_end,
                explanation=item.explanation.strip(),
                suggestion=item.suggestion.strip(),
                corrected_code=corrected,
            )
        )

    if discarded_count > 0:
        logger.info(
            "Discarded %d issue(s) with out-of-range line numbers (total_lines=%d)",
            discarded_count,
            total_lines,
        )

    return sanitized


def _compute_issue_summary(issues: list[AnalysisIssue]) -> IssueSummaryCounts:
    return IssueSummaryCounts(
        critical=sum(1 for issue in issues if issue.severity == "critical"),
        bugs=sum(1 for issue in issues if issue.type == "bug"),
        security=sum(1 for issue in issues if issue.type == "security"),
        suggestions=sum(1 for issue in issues if issue.type == "suggestion"),
    )


def analyze_code(
    payload: AnalysisRequest,
    settings: Settings | None = None,
) -> AnalysisResponse:
    """Coordinate prompt construction, Gemini invocation, and strict validation.

    Security: never executes, stores, or logs full user-submitted source code.
    """
    active_settings = settings or get_settings()
    code_bytes = len(payload.code.encode("utf-8"))
    prompt, total_lines = build_analysis_prompt(payload.code, payload.language)

    logger.info(
        "Starting code analysis | language=%s | bytes=%d | lines=%d",
        payload.language,
        code_bytes,
        total_lines,
    )

    draft = call_gemini_analysis(prompt, active_settings)
    issues = _sanitize_issues(draft.issues, total_lines)
    summary_counts = _compute_issue_summary(issues)
    clamped_score = max(0, min(100, draft.quality_score))

    logger.info(
        "Completed code analysis | language=%s | score=%d | issues=%d",
        payload.language,
        clamped_score,
        len(issues),
    )

    return AnalysisResponse(
        status="completed",
        language=payload.language,
        quality_score=clamped_score,
        summary=draft.summary.strip(),
        issue_summary=summary_counts,
        issues=issues,
    )
