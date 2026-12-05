import logging

from app.schemas.analysis import AnalysisRequest

logger = logging.getLogger(__name__)


class AnalysisNotImplementedError(Exception):
    """Raised while the AI analysis engine is not yet implemented."""


def analyze_code(payload: AnalysisRequest) -> None:
    """Entry point for code analysis service (Phase 4 will integrate AI engine).

    Security: never executes, stores, or logs full user-submitted source code.
    """
    code_bytes = len(payload.code.encode("utf-8"))
    logger.info(
        "Analysis request validated | language=%s | bytes=%d",
        payload.language,
        code_bytes,
    )
    raise AnalysisNotImplementedError("The analysis engine is not implemented yet.")
