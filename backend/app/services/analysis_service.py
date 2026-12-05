import logging
import re

from app.core.config import Settings, get_settings
from app.schemas.analysis import (
    AnalysisIssue,
    AnalysisRequest,
    AnalysisResponse,
    CategoryScores,
    GeminiIssueDraft,
    IssueSummaryCounts,
    SuggestedTestCase,
)
from app.services.gemini_service import call_gemini_analysis
from app.services.prompt_service import build_analysis_prompt

logger = logging.getLogger(__name__)

_CODE_FENCE_RE = re.compile(r"^\s*```[a-zA-Z0-9_+-]*\s*\n(.*?)\n```\s*$", re.DOTALL)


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
                plain_title=_sanitize_optional_text(item.plain_title),
                what_happened=_sanitize_optional_text(item.what_happened),
                why_it_matters=_sanitize_optional_text(item.why_it_matters),
                how_to_fix=_sanitize_optional_text(item.how_to_fix),
                beginner_tip=_sanitize_optional_text(item.beginner_tip),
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


def _sanitize_category_scores(scores: CategoryScores | None) -> CategoryScores | None:
    if scores is None:
        return None
    return CategoryScores(
        correctness=max(0, min(100, scores.correctness)),
        security=max(0, min(100, scores.security)),
        performance=max(0, min(100, scores.performance)),
        readability=max(0, min(100, scores.readability)),
        maintainability=max(0, min(100, scores.maintainability)),
    )


def _sanitize_optional_text(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    return cleaned if cleaned else None


def _sanitize_string_list(values: list[str] | None, max_items: int = 5) -> list[str] | None:
    if not values:
        return None
    cleaned: list[str] = []
    seen: set[str] = set()
    for item in values:
        if not isinstance(item, str):
            continue
        text = item.strip()
        if not text:
            continue
        key = text.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(text)
        if len(cleaned) >= max_items:
            break
    return cleaned or None


def _sanitize_improved_code(value: str | None) -> str | None:
    if not isinstance(value, str) or not value.strip():
        return None
    match = _CODE_FENCE_RE.match(value)
    cleaned = match.group(1) if match else value
    cleaned = cleaned.strip("\r\n")
    return cleaned if cleaned.strip() else None


def _sanitize_suggested_tests(
    tests: list[SuggestedTestCase] | None,
) -> list[SuggestedTestCase] | None:
    if not tests:
        return None
    cleaned: list[SuggestedTestCase] = []
    for item in tests:
        name = item.name.strip()
        desc = item.description.strip()
        code = item.code.strip("\r\n")
        if name and desc and code.strip():
            cleaned.append(SuggestedTestCase(name=name, description=desc, code=code))
    return cleaned or None


def analyze_code(
    payload: AnalysisRequest,
    settings: Settings | None = None,
) -> AnalysisResponse:
    """Coordinate prompt construction, Gemini invocation, and strict validation.

    Security: never executes, stores, or logs full user-submitted source code.
    """
    active_settings = settings or get_settings()
    active_mode = payload.analysis_mode or "deep_audit"
    active_explain_level = payload.explain_level or "beginner"
    code_bytes = len(payload.code.encode("utf-8"))
    prompt, total_lines = build_analysis_prompt(
        payload.code,
        payload.language,
        analysis_mode=active_mode,
        explain_level=active_explain_level,
    )

    logger.info(
        "Starting code analysis | language=%s | mode=%s | explain=%s | bytes=%d | lines=%d",
        payload.language,
        active_mode,
        active_explain_level,
        code_bytes,
        total_lines,
    )

    draft = call_gemini_analysis(prompt, active_settings)
    issues = _sanitize_issues(draft.issues, total_lines)
    summary_counts = _compute_issue_summary(issues)
    clamped_score = max(0, min(100, draft.quality_score))

    logger.info(
        "Completed code analysis | language=%s | mode=%s | explain=%s | score=%d | issues=%d",
        payload.language,
        active_mode,
        active_explain_level,
        clamped_score,
        len(issues),
    )

    return AnalysisResponse(
        status="completed",
        language=payload.language,
        analysis_mode=active_mode,
        explain_level=active_explain_level,
        quality_score=clamped_score,
        summary=draft.summary.strip(),
        issue_summary=summary_counts,
        issues=issues,
        category_scores=_sanitize_category_scores(draft.category_scores),
        time_complexity=_sanitize_optional_text(draft.time_complexity),
        space_complexity=_sanitize_optional_text(draft.space_complexity),
        improved_code=_sanitize_improved_code(draft.improved_code),
        suggested_tests=_sanitize_suggested_tests(draft.suggested_tests),
        fix_first=_sanitize_optional_text(draft.fix_first),
        good_things=_sanitize_string_list(draft.good_things),
    )
