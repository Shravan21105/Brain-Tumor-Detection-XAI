from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import os
import logging
import cv2
import numpy as np
import time

from ...database.connection import get_db
from ...database.models import Analysis, XAIResult, ReliabilityResult
from ...schemas.analysis import AnalysisResponse
from ...ml.gradcam import gradcam_service
from ...ml.explainability import shap_service, lime_service
from ...ml.reliability import reliability_analyzer
from ...core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/analysis/{analysis_id}/xai", response_model=AnalysisResponse)
async def generate_xai(analysis_id: str, db: Session = Depends(get_db)):
    """Generate XAI explanations (Grad-CAM, Grad-CAM++, SHAP, LIME)."""

    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis must be completed first")

    # Ensure storage directory exists
    os.makedirs(settings.ANALYSIS_FOLDER, exist_ok=True)

    target_class_idx = analysis.predicted_index
    image_path = analysis.stored_image_path

    # Generate Grad-CAM
    try:
        logger.info(f"Generating Grad-CAM for analysis {analysis_id}")
        start_time = time.time()

        heatmap = gradcam_service.generate_gradcam(image_path, target_class_idx)
        if heatmap is not None:
            # Save heatmap
            heatmap_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_heatmap.png")
            cv2.imwrite(heatmap_path, (heatmap * 255).astype(np.uint8))

            # Save overlay
            overlay = gradcam_service.overlay_heatmap_on_image(image_path, heatmap)
            if overlay is not None:
                overlay_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_overlay.png")
                cv2.imwrite(overlay_path, cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
            else:
                overlay_path = None

            processing_time = time.time() - start_time

            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam",
                status="completed",
                heatmap_path=heatmap_path,
                overlay_path=overlay_path,
                processing_time_seconds=processing_time
            )
            db.add(xai_result)
        else:
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam",
                status="failed",
                error_message="Failed to generate Grad-CAM"
            )
            db.add(xai_result)
    except Exception as e:
        logger.error(f"Grad-CAM error: {str(e)}")
        xai_result = XAIResult(
            analysis_id=analysis_id,
            method_name="gradcam",
            status="failed",
            error_message=str(e)
        )
        db.add(xai_result)

    # Generate Grad-CAM++
    try:
        logger.info(f"Generating Grad-CAM++ for analysis {analysis_id}")
        start_time = time.time()

        heatmap_pp = gradcam_service.generate_gradcam_plusplus(image_path, target_class_idx)
        if heatmap_pp is not None:
            heatmap_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_pp_heatmap.png")
            cv2.imwrite(heatmap_path, (heatmap_pp * 255).astype(np.uint8))

            overlay = gradcam_service.overlay_heatmap_on_image(image_path, heatmap_pp)
            if overlay is not None:
                overlay_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_pp_overlay.png")
                cv2.imwrite(overlay_path, cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
            else:
                overlay_path = None

            processing_time = time.time() - start_time

            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam_plusplus",
                status="completed",
                heatmap_path=heatmap_path,
                overlay_path=overlay_path,
                processing_time_seconds=processing_time
            )
            db.add(xai_result)
        else:
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam_plusplus",
                status="failed",
                error_message="Failed to generate Grad-CAM++"
            )
            db.add(xai_result)
    except Exception as e:
        logger.error(f"Grad-CAM++ error: {str(e)}")
        xai_result = XAIResult(
            analysis_id=analysis_id,
            method_name="gradcam_plusplus",
            status="failed",
            error_message=str(e)
        )
        db.add(xai_result)

    # Generate SHAP
    try:
        logger.info(f"Generating SHAP for analysis {analysis_id}")
        start_time = time.time()

        result = shap_service.generate_shap_explanation(image_path, target_class_idx, num_samples=50)
        if result is not None:
            shap_vals, original_img = result

            # Save SHAP visualization
            vis_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_shap.png")

            # Create simple visualization
            import matplotlib
            matplotlib.use('Agg')
            import matplotlib.pyplot as plt

            fig, axes = plt.subplots(1, 2, figsize=(12, 6))
            axes[0].imshow(original_img)
            axes[0].set_title('Original MRI')
            axes[0].axis('off')

            im = axes[1].imshow(shap_vals, cmap='RdBu_r', vmin=-1, vmax=1)
            axes[1].set_title('SHAP Attribution')
            axes[1].axis('off')
            plt.colorbar(im, ax=axes[1])

            plt.tight_layout()
            plt.savefig(vis_path, dpi=150, bbox_inches='tight')
            plt.close()

            processing_time = time.time() - start_time

            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="shap",
                status="completed",
                visualization_path=vis_path,
                processing_time_seconds=processing_time,
                parameters={"num_samples": 50}
            )
            db.add(xai_result)
        else:
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="shap",
                status="failed",
                error_message="Failed to generate SHAP explanation"
            )
            db.add(xai_result)
    except Exception as e:
        logger.error(f"SHAP error: {str(e)}")
        xai_result = XAIResult(
            analysis_id=analysis_id,
            method_name="shap",
            status="failed",
            error_message=str(e)
        )
        db.add(xai_result)

    # Generate LIME
    try:
        logger.info(f"Generating LIME for analysis {analysis_id}")
        start_time = time.time()

        result = lime_service.generate_lime_explanation(image_path, target_class_idx, num_samples=100)
        if result is not None:
            mask, img_boundaries = result

            vis_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_lime.png")
            cv2.imwrite(vis_path, cv2.cvtColor(img_boundaries, cv2.COLOR_RGB2BGR))

            processing_time = time.time() - start_time

            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="lime",
                status="completed",
                visualization_path=vis_path,
                processing_time_seconds=processing_time,
                parameters={"num_samples": 100}
            )
            db.add(xai_result)
        else:
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="lime",
                status="failed",
                error_message="Failed to generate LIME explanation"
            )
            db.add(xai_result)
    except Exception as e:
        logger.error(f"LIME error: {str(e)}")
        xai_result = XAIResult(
            analysis_id=analysis_id,
            method_name="lime",
            status="failed",
            error_message=str(e)
        )
        db.add(xai_result)

    db.commit()
    db.refresh(analysis)

    return analysis

@router.post("/analysis/{analysis_id}/reliability", response_model=AnalysisResponse)
async def generate_reliability(analysis_id: str, db: Session = Depends(get_db)):
    """Generate reliability analysis (faithfulness, stability, consistency)."""

    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis must be completed first")

    target_class_idx = analysis.predicted_index
    image_path = analysis.stored_image_path

    # Get XAI heatmaps for consistency analysis
    xai_heatmaps = {}
    for xai in analysis.xai_results:
        if xai.status == "completed" and xai.heatmap_path and os.path.exists(xai.heatmap_path):
            heatmap_img = cv2.imread(xai.heatmap_path, cv2.IMREAD_GRAYSCALE)
            if heatmap_img is not None:
                xai_heatmaps[xai.method_name] = heatmap_img.astype(np.float32) / 255.0

    # Compute faithfulness
    try:
        logger.info(f"Computing faithfulness for analysis {analysis_id}")

        if "gradcam" in xai_heatmaps:
            faithfulness_result = reliability_analyzer.compute_faithfulness(
                image_path, xai_heatmaps["gradcam"], target_class_idx, num_steps=10
            )

            if faithfulness_result:
                reliability = ReliabilityResult(
                    analysis_id=analysis_id,
                    metric_name="faithfulness",
                    status="completed",
                    score=faithfulness_result["faithfulness_score"],
                    metrics_data=faithfulness_result,
                    interpretation=faithfulness_result["interpretation"]
                )
                db.add(reliability)
    except Exception as e:
        logger.error(f"Faithfulness error: {str(e)}")
        reliability = ReliabilityResult(
            analysis_id=analysis_id,
            metric_name="faithfulness",
            status="failed",
            error_message=str(e)
        )
        db.add(reliability)

    # Compute stability
    try:
        logger.info(f"Computing stability for analysis {analysis_id}")

        stability_result = reliability_analyzer.compute_stability(
            image_path, target_class_idx, perturbation_strength=0.05, num_perturbations=5
        )

        if stability_result:
            reliability = ReliabilityResult(
                analysis_id=analysis_id,
                metric_name="stability",
                status="completed",
                score=stability_result["average_similarity"],
                metrics_data=stability_result,
                interpretation=stability_result["interpretation"]
            )
            db.add(reliability)
    except Exception as e:
        logger.error(f"Stability error: {str(e)}")
        reliability = ReliabilityResult(
            analysis_id=analysis_id,
            metric_name="stability",
            status="failed",
            error_message=str(e)
        )
        db.add(reliability)

    # Compute consistency
    try:
        logger.info(f"Computing consistency for analysis {analysis_id}")

        if len(xai_heatmaps) >= 2:
            consistency_result = reliability_analyzer.compute_consistency(
                image_path, target_class_idx, xai_heatmaps
            )

            if consistency_result:
                reliability = ReliabilityResult(
                    analysis_id=analysis_id,
                    metric_name="consistency",
                    status="completed",
                    score=consistency_result["average_correlation"],
                    metrics_data=consistency_result,
                    interpretation=consistency_result["interpretation"]
                )
                db.add(reliability)
    except Exception as e:
        logger.error(f"Consistency error: {str(e)}")
        reliability = ReliabilityResult(
            analysis_id=analysis_id,
            metric_name="consistency",
            status="failed",
            error_message=str(e)
        )
        db.add(reliability)

    db.commit()
    db.refresh(analysis)

    return analysis

@router.get("/analysis/{analysis_id}/xai", response_model=AnalysisResponse)
async def get_xai_results(analysis_id: str, db: Session = Depends(get_db)):
    """Get XAI results for an analysis."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis

@router.get("/analysis/{analysis_id}/reliability", response_model=AnalysisResponse)
async def get_reliability_results(analysis_id: str, db: Session = Depends(get_db)):
    """Get reliability results for an analysis."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis
