from fastapi import APIRouter

from backend.core.config import settings
from backend.models.common import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    return HealthResponse(
        app=settings.app_name,
        environment=settings.app_env,
        status="ok",
        version=settings.app_version,
    )

