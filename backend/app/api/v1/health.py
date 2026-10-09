from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
import logging

from ...database.connection import get_db
from ...schemas.analysis import HealthResponse, ModelHealthResponse, DatabaseHealthResponse
from ...ml.model_loader import model_service
from ...core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Basic health check."""
    return HealthResponse(
        status="healthy",
        app_name=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT
    )

@router.get("/health/model", response_model=ModelHealthResponse)
async def model_health():
    """Check model loading status."""
    return ModelHealthResponse(
        status="healthy" if model_service.is_ready else "unhealthy",
        model_name="VGG16",
        is_ready=model_service.is_ready,
        metadata=model_service.metadata if model_service.is_ready else None,
        error_message=model_service.error_message
    )

@router.get("/health/database", response_model=DatabaseHealthResponse)
async def database_health(db: Session = Depends(get_db)):
    """Check database connection."""
    try:
        # Execute simple query
        db.execute(text("SELECT 1"))
        return DatabaseHealthResponse(
            status="healthy",
            connected=True,
            error_message=None
        )
    except Exception as e:
        logger.error(f"Database health check failed: {str(e)}")
        return DatabaseHealthResponse(
            status="unhealthy",
            connected=False,
            error_message=str(e)
        )
