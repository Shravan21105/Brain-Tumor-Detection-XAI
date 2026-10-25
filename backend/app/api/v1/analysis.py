from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
import uuid
import os
import shutil
import logging
from datetime import datetime

from ...database.connection import get_db
from ...database.models import Analysis, ClassProbability, XAIResult, ReliabilityResult
from ...schemas.analysis import AnalysisResponse, AnalysisSummary, HistoryResponse
from ...ml.model_loader import model_service
from ...ml.inference import inference_service
from ...ml.preprocessing import preprocessor
from ...core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/analysis", response_model=AnalysisResponse, status_code=201)
async def create_analysis(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload MRI image and create initial analysis."""
    try:
        # Validate model is ready
        if not model_service.is_ready:
            raise HTTPException(status_code=503, detail="Model not ready")

        # Check file size
        file.file.seek(0, 2)
        file_size = file.file.tell()
        file.file.seek(0)

        if file_size > settings.MAX_UPLOAD_SIZE:
            raise HTTPException(status_code=400, detail="File too large")

        # Generate unique analysis ID
        analysis_id = str(uuid.uuid4())

        # Ensure upload folder exists
        os.makedirs(settings.UPLOAD_FOLDER, exist_ok=True)

        # Save uploaded file
        file_ext = os.path.splitext(file.filename)[1]
        stored_filename = f"{analysis_id}{file_ext}"
        stored_path = os.path.join(settings.UPLOAD_FOLDER, stored_filename)

        with open(stored_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Validate image
        is_valid, error_msg, metadata = preprocessor.validate_image(stored_path)
        if not is_valid:
            os.remove(stored_path)
            raise HTTPException(status_code=400, detail=error_msg)

        # Create analysis record
        analysis = Analysis(
            id=analysis_id,
            original_filename=file.filename,
            stored_image_path=stored_path,
            status="processing"
        )
        db.add(analysis)
        db.commit()
        db.refresh(analysis)

        # Run inference
        try:
            prediction_result = inference_service.predict(stored_path)
            if prediction_result is None:
                raise Exception("Inference failed")

            # Update analysis with prediction
            analysis.predicted_class = prediction_result["predicted_class"]
            analysis.predicted_index = prediction_result["predicted_index"]
            analysis.confidence = prediction_result["confidence"]
            analysis.status = "completed"

            # Store class probabilities
            for class_name, prob in prediction_result["probabilities"].items():
                class_prob = ClassProbability(
                    analysis_id=analysis_id,
                    class_name=class_name,
                    probability=prob
                )
                db.add(class_prob)

            db.commit()
            db.refresh(analysis)

        except Exception as e:
            logger.error(f"Inference error: {str(e)}")
            analysis.status = "failed"
            analysis.error_message = str(e)
            db.commit()
            raise HTTPException(status_code=500, detail=f"Inference failed: {str(e)}")

        return analysis

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/analysis/{analysis_id}", response_model=AnalysisResponse)
@router.get("/analyses/{analysis_id}", response_model=AnalysisResponse)
async def get_analysis(analysis_id: str, db: Session = Depends(get_db)):
    """Get analysis by ID."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis

@router.delete("/analysis/{analysis_id}")
@router.delete("/analyses/{analysis_id}")
async def delete_analysis(analysis_id: str, db: Session = Depends(get_db)):
    """Delete analysis and associated files."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    try:
        # Delete stored image
        if os.path.exists(analysis.stored_image_path):
            os.remove(analysis.stored_image_path)

        # Delete XAI artifacts
        for xai in analysis.xai_results:
            for path in [xai.heatmap_path, xai.overlay_path, xai.visualization_path]:
                if path and os.path.exists(path):
                    os.remove(path)

        # Delete report
        if analysis.report and os.path.exists(analysis.report.pdf_path):
            os.remove(analysis.report.pdf_path)

        # Delete database record (cascade will handle related records)
        db.delete(analysis)
        db.commit()

        return {"message": "Analysis deleted successfully", "analysis_id": analysis_id}

    except Exception as e:
        logger.error(f"Error deleting analysis: {str(e)}")
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history", response_model=HistoryResponse)
async def get_history(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get analysis history."""
    # Get all analyses
    total_count = db.query(Analysis).count()
    completed_count = db.query(Analysis).filter(Analysis.status == "completed").count()
    failed_count = db.query(Analysis).filter(Analysis.status == "failed").count()

    # Get latest date
    latest = db.query(Analysis).order_by(Analysis.created_at.desc()).first()
    latest_date = latest.created_at if latest else None

    # Get analyses with pagination
    analyses = db.query(Analysis).order_by(Analysis.created_at.desc()).offset(skip).limit(limit).all()

    # Transform to summary
    summaries = []
    for analysis in analyses:
        summaries.append(AnalysisSummary(
            id=analysis.id,
            original_filename=analysis.original_filename,
            created_at=analysis.created_at,
            status=analysis.status,
            predicted_class=analysis.predicted_class,
            confidence=analysis.confidence,
            has_report=analysis.report is not None,
            has_xai=len(analysis.xai_results) > 0,
            has_reliability=len(analysis.reliability_results) > 0,
            has_scientific_explanation=analysis.scientific_explanation is not None
        ))

    return HistoryResponse(
        total_count=total_count,
        completed_count=completed_count,
        failed_count=failed_count,
        latest_date=latest_date,
        analyses=summaries
    )
