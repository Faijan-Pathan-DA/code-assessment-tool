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
