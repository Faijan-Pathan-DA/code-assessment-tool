from typing import Literal
from pydantic import BaseModel, Field, field_validator

SUPPORTED_LANGUAGES: tuple[str, ...] = (
    "python",
    "javascript",
    "c",
    "cpp",
    "java",
    "csharp",
)

MAX_CODE_BYTES = 100 * 1024  # 100 KB

IssueType = Literal["syntax_error", "bug", "security", "suggestion"]
IssueSeverity = Literal["critical", "high", "medium", "low", "info"]


class AnalysisRequest(BaseModel):
    """Validated request payload for code analysis."""

    code: str = Field(..., description="Source code text to analyze.")
    language: str = Field(..., description="Target programming language identifier.")

    @field_validator("code")
    @classmethod
    def validate_code(cls, value: str) -> str:
        if len(value) == 0:
            raise ValueError("Code submission must not be empty.")
        if not value.strip():
            raise ValueError("Code submission must not contain only whitespace.")
        if "\x00" in value:
            raise ValueError("Code submission must be plain text source code.")
        if len(value.encode("utf-8")) > MAX_CODE_BYTES:
            raise ValueError("Code submission exceeds the 100 KB maximum size limit.")
        return value

    @field_validator("language")
    @classmethod
    def validate_language(cls, value: str) -> str:
        if value not in SUPPORTED_LANGUAGES:
            supported = ", ".join(SUPPORTED_LANGUAGES)
            raise ValueError(
                f"Unsupported language '{value}'. Supported languages are: {supported}."
            )
        return value


class GeminiIssueDraft(BaseModel):
    """Raw issue item returned by Gemini before line-range sanitization."""

    type: IssueType
    severity: IssueSeverity
    title: str = Field(..., min_length=1, max_length=200)
    line_start: int | None = None
    line_end: int | None = None
    explanation: str = Field(..., min_length=1, max_length=2000)
    suggestion: str = Field(..., min_length=1, max_length=2000)
    corrected_code: str | None = Field(default=None, max_length=10000)


class GeminiAnalysisDraft(BaseModel):
    """Structured JSON schema expected from Gemini."""

    quality_score: int = Field(..., ge=0, le=100)
    summary: str = Field(..., min_length=1, max_length=1000)
    issues: list[GeminiIssueDraft] = Field(default_factory=list)


class AnalysisIssue(BaseModel):
    """Validated and sanitized code analysis issue."""

    id: str
    type: IssueType
    severity: IssueSeverity
    title: str
    line_start: int | None = None
    line_end: int | None = None
    explanation: str
    suggestion: str
    corrected_code: str | None = None


class IssueSummaryCounts(BaseModel):
    """Aggregated counts matching frontend summary categories."""

    critical: int = Field(default=0, ge=0)
    bugs: int = Field(default=0, ge=0)
    security: int = Field(default=0, ge=0)
    suggestions: int = Field(default=0, ge=0)


class AnalysisResponse(BaseModel):
    """Final validated analysis response returned to clients."""

    status: Literal["completed"] = "completed"
    language: str
    quality_score: int = Field(..., ge=0, le=100)
    summary: str
    issue_summary: IssueSummaryCounts
    issues: list[AnalysisIssue]
