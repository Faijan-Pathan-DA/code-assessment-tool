from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.schemas.analysis import AnalysisRequest
from app.services.analysis_service import AnalysisNotImplementedError, analyze_code

router = APIRouter(prefix="/api/v1", tags=["analysis"])


@router.post("/analyze")
def analyze_endpoint(payload: AnalysisRequest) -> JSONResponse:
    """Validate an analysis submission and delegate to the analysis service."""
    try:
        analyze_code(payload)
    except AnalysisNotImplementedError as exc:
        return JSONResponse(
            status_code=501,
            content={
                "detail": str(exc),
                "status": "not_implemented",
            },
        )
    return JSONResponse(status_code=200, content={"status": "ok"})
