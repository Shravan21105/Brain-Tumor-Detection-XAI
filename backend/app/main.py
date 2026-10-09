from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
import os

from .core.config import settings
from .database.connection import init_db
from .ml.model_loader import model_service
from .api.v1 import health, analysis, xai, reports

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Brain MRI Analysis with Deep Learning and Explainable AI"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create storage directories
os.makedirs(settings.UPLOAD_FOLDER, exist_ok=True)
os.makedirs(settings.ANALYSIS_FOLDER, exist_ok=True)
os.makedirs(settings.REPORTS_FOLDER, exist_ok=True)

# Mount static files for artifacts
app.mount("/api/v1/static/uploads", StaticFiles(directory=settings.UPLOAD_FOLDER), name="uploads")
app.mount("/api/v1/static/analyses", StaticFiles(directory=settings.ANALYSIS_FOLDER), name="analyses")
app.mount("/api/v1/static/reports", StaticFiles(directory=settings.REPORTS_FOLDER), name="reports")

# Include API routers
app.include_router(health.router, prefix="/api/v1", tags=["Health"])
app.include_router(analysis.router, prefix="/api/v1", tags=["Analysis"])
app.include_router(xai.router, prefix="/api/v1", tags=["XAI & Reliability"])
app.include_router(reports.router, prefix="/api/v1", tags=["Reports"])

# Startup event
@app.on_event("startup")
async def startup_event():
    """Initialize services on startup."""
    logger.info("Starting NeuroXAI Backend...")

    # Initialize database
    logger.info("Initializing database...")
    try:
        init_db()
        logger.info("Database initialized successfully")
    except Exception as e:
        logger.error(f"Database initialization failed: {str(e)}")

    # Load VGG16 model
    logger.info("Loading VGG16 model...")
    if model_service.load_model():
        logger.info("VGG16 model loaded successfully")
        logger.info(f"Model metadata: {model_service.metadata}")
    else:
        logger.error("Failed to load VGG16 model")
        logger.error(f"Error: {model_service.error_message}")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown."""
    logger.info("Shutting down NeuroXAI Backend...")

@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
        "health": "/api/v1/health"
    }
