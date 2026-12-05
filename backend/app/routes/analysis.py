from fastapi import APIRouter, HTTPException

from app.schemas.analysis import AnalysisRequest, AnalysisResponse
from app.services.analysis_service import analyze_code
from app.services.gemini_service import (
    GeminiAuthError,
    GeminiInvalidResponseError,
    GeminiPermanentRequestError,
    GeminiRateLimitError,
    GeminiTimeoutError,
    GeminiUpstreamError,
    MissingApiKeyError,
)

router = APIRouter(prefix="/api/v1", tags=["analysis"])


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_endpoint(payload: AnalysisRequest) -> AnalysisResponse:
    """Validate an analysis submission, run AI review, and map errors cleanly."""
    try:
        return analyze_code(payload)
    except MissingApiKeyError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except (GeminiAuthError, GeminiPermanentRequestError) as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except GeminiRateLimitError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from exc
    except GeminiTimeoutError as exc:
        raise HTTPException(status_code=504, detail=str(exc)) from exc
    except (GeminiInvalidResponseError, GeminiUpstreamError) as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
