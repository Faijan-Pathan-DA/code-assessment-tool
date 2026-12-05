import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.core.config import get_settings
from app.routes.analysis import router as analysis_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-7s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


class HealthResponse(BaseModel):
    status: str
    application: str
    model: str
    version: str


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title=f"{settings.app_name} API",
        version=settings.app_version,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials="*" not in settings.allowed_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        errors = [
            {
                "field": ".".join(str(part) for part in err.get("loc", ())),
                "message": err.get("msg", "Invalid input."),
            }
            for err in exc.errors()
        ]
        summary = errors[0]["message"] if errors else "Invalid request payload."
        return JSONResponse(
            status_code=422,
            content={
                "detail": summary,
                "errors": errors,
            },
        )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(
        _request: Request,
        _exc: Exception,
    ) -> JSONResponse:
        logger.error("Unhandled server error while processing request")
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected internal server error occurred."},
        )

    @application.get("/health", response_model=HealthResponse)
    @application.get("/api/health", response_model=HealthResponse)
    def health_check() -> HealthResponse:
        """Return service health status and active model telemetry for CodeLens."""
        current_settings = get_settings()
        return HealthResponse(
            status="healthy",
            application=current_settings.app_name,
            model=current_settings.gemini_model,
            version=current_settings.app_version,
        )

    application.include_router(analysis_router)
    return application


app = create_app()
