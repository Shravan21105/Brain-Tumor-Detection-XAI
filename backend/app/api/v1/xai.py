import os
import time
import logging
from typing import Optional
import numpy as np
import cv2
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ...database.connection import get_db
from ...database.models import Analysis, XAIResult, ReliabilityResult, ScientificExplanation
from ...schemas.analysis import (
    AnalysisResponse, 
    XAIResultResponse, 
    ReliabilityResultResponse,
    ScientificExplanationResponse,
    AnatomicalContextData,
    AnatomicalComparisonRequest
)
from ...ml.preprocessing import preprocessor
from ...ml.gradcam import gradcam_service
from ...ml.reliability import reliability_analyzer
from ...services.scientific_explanation_service import scientific_explanation_service, VERIFIED_MEDICAL_REFERENCES
from ...core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/analysis/{analysis_id}/xai", response_model=AnalysisResponse)
@router.post("/analysis/{analysis_id}/explanations", response_model=AnalysisResponse)
async def generate_xai(
    analysis_id: str,
    target_class_idx: Optional[int] = Query(None, description="Optional target class index (0: pituitary, 1: glioma, 2: meningioma, 3: notumor)"),
    db: Session = Depends(get_db)
):
    """Generate XAI explanations (Grad-CAM and Grad-CAM++ only)."""

    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis must be completed first")

    # Ensure storage directory exists
    os.makedirs(settings.ANALYSIS_FOLDER, exist_ok=True)

    # Determine target class index
    if target_class_idx is None or target_class_idx < 0 or target_class_idx >= len(settings.CLASS_NAMES):
        target_class_idx = analysis.predicted_index if analysis.predicted_index is not None else 0

    target_class_name = settings.CLASS_NAMES[target_class_idx]
    image_path = analysis.stored_image_path

    if not os.path.exists(image_path):
        raise HTTPException(status_code=400, detail="Original MRI image file not found on server")

    # Clean up previous XAI results for this analysis to avoid duplicate clutter
    db.query(XAIResult).filter(XAIResult.analysis_id == analysis_id).delete()
    db.commit()

    # 1. Generate Grad-CAM
    try:
        logger.info(f"Generating Grad-CAM for analysis {analysis_id} (class: {target_class_name})")
        start_time = time.time()
        heatmap, cam_meta = gradcam_service.generate_gradcam(image_path, target_class_idx, return_metadata=True)

        if heatmap is not None:
            orig_bgr = cv2.imread(image_path)
            orig_h, orig_w = orig_bgr.shape[:2] if orig_bgr is not None else (224, 224)

            # Generate and save true colorized scientific raw heatmap (JET colormap)
            colored_heatmap = gradcam_service.generate_colored_heatmap(heatmap, target_size=(orig_w, orig_h))
            heatmap_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_heatmap.png")
            cv2.imwrite(heatmap_path, colored_heatmap)

            # Generate and save overlay on original MRI
            overlay = gradcam_service.overlay_heatmap_on_image(image_path, heatmap, alpha=0.45)
            if overlay is not None:
                overlay_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_overlay.png")
                cv2.imwrite(overlay_path, cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
            else:
                overlay_path = None

            proc_time = time.time() - start_time
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam",
                status="completed",
                heatmap_path=heatmap_path,
                overlay_path=overlay_path,
                processing_time_seconds=proc_time,
                parameters={
                    "target_class": target_class_name,
                    "target_class_idx": target_class_idx,
                    "model_version": analysis.model_version,
                    "target_layer": cam_meta.get("target_layer", "block5_conv3"),
                    "input_dimensions": [orig_w, orig_h],
                    "heatmap_dimensions": cam_meta.get("activation_shape", [1, 14, 14, 512])[1:3],
                    "normalization": "min-max non-negative ReLU",
                    "colormap": "JET (Deep Blue=0, Cyan, Yellow, Red=Max)",
                    "overlay_alpha": 0.45,
                    "validation_status": "valid" if not cam_meta.get("is_constant") else "degenerate_constant_map",
                    "attribution_stats": {
                        "min": cam_meta.get("raw_min"),
                        "max": cam_meta.get("raw_max"),
                        "mean": cam_meta.get("raw_mean"),
                        "std": cam_meta.get("raw_std")
                    },
                    "warnings": "Attribution map is effectively constant or zero." if cam_meta.get("is_constant") else None
                }
            )
        else:
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam",
                status="failed",
                error_message="Grad-CAM returned empty feature gradients."
            )
        db.add(xai_result)
    except Exception as e:
        logger.error(f"Grad-CAM execution error: {str(e)}")
        db.add(XAIResult(analysis_id=analysis_id, method_name="gradcam", status="failed", error_message=str(e)))

    # 2. Generate Grad-CAM++
    try:
        logger.info(f"Generating Grad-CAM++ for analysis {analysis_id} (class: {target_class_name})")
        start_time = time.time()
        heatmap_pp, cam_pp_meta = gradcam_service.generate_gradcam_plusplus(image_path, target_class_idx, return_metadata=True)

        if heatmap_pp is not None:
            orig_bgr = cv2.imread(image_path)
            orig_h, orig_w = orig_bgr.shape[:2] if orig_bgr is not None else (224, 224)

            # Generate and save true colorized scientific raw heatmap (JET colormap)
            colored_heatmap_pp = gradcam_service.generate_colored_heatmap(heatmap_pp, target_size=(orig_w, orig_h))
            heatmap_pp_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_pp_heatmap.png")
            cv2.imwrite(heatmap_pp_path, colored_heatmap_pp)

            # Generate and save overlay on original MRI
            overlay_pp = gradcam_service.overlay_heatmap_on_image(image_path, heatmap_pp, alpha=0.45)
            if overlay_pp is not None:
                overlay_pp_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_pp_overlay.png")
                cv2.imwrite(overlay_pp_path, cv2.cvtColor(overlay_pp, cv2.COLOR_RGB2BGR))
            else:
                overlay_pp_path = None

            proc_time = time.time() - start_time
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam_plusplus",
                status="completed",
                heatmap_path=heatmap_pp_path,
                overlay_path=overlay_pp_path,
                processing_time_seconds=proc_time,
                parameters={
                    "target_class": target_class_name,
                    "target_class_idx": target_class_idx,
                    "model_version": analysis.model_version,
                    "target_layer": cam_pp_meta.get("target_layer", "block5_conv3"),
                    "input_dimensions": [orig_w, orig_h],
                    "heatmap_dimensions": cam_pp_meta.get("activation_shape", [1, 14, 14, 512])[1:3],
                    "weighting": "Chattopadhay et al. (2018) Eq. 19 logit reduction",
                    "normalization": "min-max non-negative ReLU",
                    "colormap": "JET (Deep Blue=0, Cyan, Yellow, Red=Max)",
                    "overlay_alpha": 0.45,
                    "validation_status": "valid" if not cam_pp_meta.get("is_constant") else "degenerate_constant_map",
                    "attribution_stats": {
                        "min": cam_pp_meta.get("raw_min"),
                        "max": cam_pp_meta.get("raw_max"),
                        "mean": cam_pp_meta.get("raw_mean"),
                        "std": cam_pp_meta.get("raw_std")
                    },
                    "warnings": "Attribution map is effectively constant or zero." if cam_pp_meta.get("is_constant") else None
                }
            )
        else:
            xai_result = XAIResult(
                analysis_id=analysis_id,
                method_name="gradcam_plusplus",
                status="failed",
                error_message="Grad-CAM++ higher order weighting failed."
            )
        db.add(xai_result)
    except Exception as e:
        logger.error(f"Grad-CAM++ execution error: {str(e)}")
        db.add(XAIResult(analysis_id=analysis_id, method_name="gradcam_plusplus", status="failed", error_message=str(e)))

    db.commit()
    db.refresh(analysis)
    return analysis


async def _execute_reliability(
    analysis_id: str,
    metric: Optional[str] = None,
    method: Optional[str] = None,
    db: Session = None
):
    """Internal helper to execute and upsert reliability assessment results."""
    if metric and metric not in ["faithfulness", "stability", "consistency", "shortcut", "shortcut_sensitivity"]:
        raise HTTPException(status_code=400, detail=f"Unsupported reliability metric: {metric}")

    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis must be completed first")

    target_class_idx = analysis.predicted_index if analysis.predicted_index is not None else 0
    image_path = analysis.stored_image_path

    if not os.path.exists(image_path):
        raise HTTPException(status_code=400, detail="MRI image file not found on server")

    # Helper to get existing or create new ReliabilityResult
    def get_or_create_rel(metric_name: str) -> ReliabilityResult:
        res = db.query(ReliabilityResult).filter(
            ReliabilityResult.analysis_id == analysis_id,
            ReliabilityResult.metric_name == metric_name
        ).first()
        if not res:
            res = ReliabilityResult(analysis_id=analysis_id, metric_name=metric_name, status="pending")
            db.add(res)
        return res

    # Collect available heatmaps safely
    heatmaps = {}
    for xai in analysis.xai_results:
        if xai.status == "completed" and xai.heatmap_path and os.path.exists(xai.heatmap_path):
            img_g = cv2.imread(xai.heatmap_path, cv2.IMREAD_GRAYSCALE)
            if img_g is not None:
                heatmaps[xai.method_name] = img_g.astype(np.float32) / 255.0

    # 1. Faithfulness
    if metric is None or metric == "faithfulness":
        faith_row = get_or_create_rel("faithfulness")
        try:
            logger.info(f"Computing faithfulness for analysis {analysis_id}")
            
            # Select reference heatmap safely without evaluating numpy array boolean truth value
            ref_heatmap = None
            eval_method_name = "gradcam"
            if method and method in heatmaps and heatmaps[method] is not None:
                ref_heatmap = heatmaps[method]
                eval_method_name = method
            elif "gradcam" in heatmaps and heatmaps["gradcam"] is not None:
                ref_heatmap = heatmaps["gradcam"]
                eval_method_name = "gradcam"
            elif "gradcam_plusplus" in heatmaps and heatmaps["gradcam_plusplus"] is not None:
                ref_heatmap = heatmaps["gradcam_plusplus"]
                eval_method_name = "gradcam_plusplus"
            elif len(heatmaps) > 0:
                first_key = next(iter(heatmaps.keys()))
                ref_heatmap = heatmaps[first_key]
                eval_method_name = first_key

            if ref_heatmap is None:
                # Generate Grad-CAM on the fly as fallback
                ref_heatmap = gradcam_service.generate_gradcam(image_path, target_class_idx)
                eval_method_name = "gradcam (on-the-fly)"

            if ref_heatmap is not None:
                faith_data = reliability_analyzer.compute_faithfulness(image_path, ref_heatmap, target_class_idx, num_steps=10)
                if faith_data:
                    faith_data["evaluated_method"] = eval_method_name
                    faith_row.status = "completed"
                    faith_row.score = faith_data["faithfulness_score"]
                    faith_row.metrics_data = faith_data
                    faith_row.interpretation = faith_data["interpretation"]
                    faith_row.error_message = None
                else:
                    faith_row.status = "failed"
                    faith_row.error_message = "Perturbation trajectory calculation failed"
            else:
                faith_row.status = "failed"
                faith_row.error_message = "No reference explanation heatmap available for faithfulness audit"
        except Exception as e:
            logger.error(f"Faithfulness error: {str(e)}", exc_info=True)
            faith_row.status = "failed"
            faith_row.error_message = str(e)

    # 2. Stability
    if metric is None or metric == "stability":
        stab_row = get_or_create_rel("stability")
        try:
            logger.info(f"Computing stability for analysis {analysis_id}")
            stab_data = reliability_analyzer.compute_stability(image_path, target_class_idx, perturbation_strength=0.05, num_trials=5)
            if stab_data:
                stab_row.status = "completed"
                stab_row.score = stab_data["stability_score"]
                stab_row.metrics_data = stab_data
                stab_row.interpretation = stab_data["interpretation"]
                stab_row.error_message = None
            else:
                stab_row.status = "failed"
                stab_row.error_message = "Perturbation stability trials failed"
        except Exception as e:
            logger.error(f"Stability error: {str(e)}", exc_info=True)
            stab_row.status = "failed"
            stab_row.error_message = str(e)

    # 3. Consistency
    if metric is None or metric == "consistency":
        const_row = get_or_create_rel("consistency")
        try:
            logger.info(f"Computing cross-method consistency for analysis {analysis_id}")
            if len(heatmaps) >= 2:
                const_data = reliability_analyzer.compute_consistency(image_path, target_class_idx, heatmaps)
                if const_data:
                    const_row.status = "completed"
                    const_row.score = const_data["consistency_score"]
                    const_row.metrics_data = const_data
                    const_row.interpretation = const_data["interpretation"]
                    const_row.error_message = None
                else:
                    const_row.status = "failed"
                    const_row.error_message = "Pairwise matrix computation failed"
            else:
                const_row.status = "failed"
                const_row.error_message = f"Need at least 2 completed XAI methods for consistency analysis (found {len(heatmaps)})"
        except Exception as e:
            logger.error(f"Consistency error: {str(e)}", exc_info=True)
            const_row.status = "failed"
            const_row.error_message = str(e)

    # 4. Shortcut-Learning Audits
    if metric is None or metric in ["shortcut", "shortcut_sensitivity"]:
        short_row = get_or_create_rel("shortcut")
        try:
            logger.info(f"Running shortcut-learning audits for analysis {analysis_id}")
            short_data = reliability_analyzer.compute_shortcut_audits(image_path, target_class_idx)
            if short_data:
                short_row.status = "completed"
                short_row.score = short_data["shortcut_score"]
                short_row.metrics_data = short_data
                short_row.interpretation = short_data["interpretation"]
                short_row.error_message = None
            else:
                short_row.status = "failed"
                short_row.error_message = "Shortcut audits failed to execute"
        except Exception as e:
            logger.error(f"Shortcut audit error: {str(e)}", exc_info=True)
            short_row.status = "failed"
            short_row.error_message = str(e)

    db.commit()
    db.refresh(analysis)
    return analysis


@router.post("/analysis/{analysis_id}/reliability", response_model=AnalysisResponse)
async def generate_all_reliability(
    analysis_id: str,
    method: Optional[str] = Query(None, description="Optional explanation method for faithfulness evaluation"),
    db: Session = Depends(get_db)
):
    """Execute complete reliability assessment across all metrics."""
    return await _execute_reliability(analysis_id, metric=None, method=method, db=db)


@router.post("/analysis/{analysis_id}/reliability/{metric}", response_model=AnalysisResponse)
async def generate_single_reliability(
    analysis_id: str,
    metric: str,
    method: Optional[str] = Query(None, description="Optional explanation method for faithfulness evaluation"),
    db: Session = Depends(get_db)
):
    """Execute or retry a single reliability audit metric."""
    return await _execute_reliability(analysis_id, metric=metric, method=method, db=db)


@router.get("/analysis/{analysis_id}/xai", response_model=AnalysisResponse)
@router.get("/analysis/{analysis_id}/explanations", response_model=AnalysisResponse)
async def get_xai_results(analysis_id: str, db: Session = Depends(get_db)):
    """Retrieve full analysis and explanation results."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis


@router.get("/analysis/{analysis_id}/explanations/{method}", response_model=XAIResultResponse)
async def get_method_explanation(analysis_id: str, method: str, db: Session = Depends(get_db)):
    """Retrieve explanation for a single method."""
    xai = db.query(XAIResult).filter(XAIResult.analysis_id == analysis_id, XAIResult.method_name == method).first()
    if not xai:
        raise HTTPException(status_code=404, detail=f"Explanation for method {method} not found")
    return xai


@router.post("/analysis/{analysis_id}/explanations/{method}", response_model=XAIResultResponse)
async def generate_method_explanation(
    analysis_id: str,
    method: str,
    target_class_idx: Optional[int] = Query(None, description="Optional target class index"),
    db: Session = Depends(get_db)
):
    """
    Generate or retry a specific XAI explanation (gradcam, gradcam_plusplus).
    Updates only the targeted method, preserving existing completed explanations.
    """
    if method not in ["gradcam", "gradcam_plusplus"]:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported explanation method: '{method}'. The active Explainable AI workflow supports 'gradcam' and 'gradcam_plusplus' only."
        )

    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis must be completed first")

    os.makedirs(settings.ANALYSIS_FOLDER, exist_ok=True)

    if target_class_idx is None or target_class_idx < 0 or target_class_idx >= len(settings.CLASS_NAMES):
        target_class_idx = analysis.predicted_index if analysis.predicted_index is not None else 0

    target_class_name = settings.CLASS_NAMES[target_class_idx]
    image_path = analysis.stored_image_path

    if not os.path.exists(image_path):
        raise HTTPException(status_code=400, detail="Original MRI image file not found on server")

    # Find existing result or create new one
    xai_res = db.query(XAIResult).filter(
        XAIResult.analysis_id == analysis_id,
        XAIResult.method_name == method
    ).first()

    if not xai_res:
        xai_res = XAIResult(analysis_id=analysis_id, method_name=method, status="pending")
        db.add(xai_res)

    if method == "gradcam":
        try:
            start_time = time.time()
            heatmap, cam_meta = gradcam_service.generate_gradcam(image_path, target_class_idx, return_metadata=True)
            if heatmap is not None:
                orig_bgr = cv2.imread(image_path)
                orig_h, orig_w = orig_bgr.shape[:2] if orig_bgr is not None else (224, 224)

                colored_heatmap = gradcam_service.generate_colored_heatmap(heatmap, target_size=(orig_w, orig_h))
                heatmap_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_heatmap.png")
                cv2.imwrite(heatmap_path, colored_heatmap)

                overlay = gradcam_service.overlay_heatmap_on_image(image_path, heatmap, alpha=0.45)
                overlay_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_overlay.png") if overlay is not None else None
                if overlay is not None:
                    cv2.imwrite(overlay_path, cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))

                xai_res.status = "completed"
                xai_res.heatmap_path = heatmap_path
                xai_res.overlay_path = overlay_path
                xai_res.processing_time_seconds = time.time() - start_time
                xai_res.error_message = None
                xai_res.parameters = {
                    "target_class": target_class_name,
                    "target_class_idx": target_class_idx,
                    "model_version": analysis.model_version,
                    "target_layer": cam_meta.get("target_layer", "block5_conv3"),
                    "input_dimensions": [orig_w, orig_h],
                    "heatmap_dimensions": cam_meta.get("activation_shape", [1, 14, 14, 512])[1:3],
                    "normalization": "min-max non-negative ReLU",
                    "colormap": "JET (Deep Blue=0, Cyan, Yellow, Red=Max)",
                    "overlay_alpha": 0.45,
                    "validation_status": "valid" if not cam_meta.get("is_constant") else "degenerate_constant_map",
                    "attribution_stats": {
                        "min": cam_meta.get("raw_min"),
                        "max": cam_meta.get("raw_max"),
                        "mean": cam_meta.get("raw_mean"),
                        "std": cam_meta.get("raw_std")
                    },
                    "warnings": "Attribution map is effectively constant or zero." if cam_meta.get("is_constant") else None
                }
            else:
                xai_res.status = "failed"
                xai_res.error_message = "Grad-CAM generation failed."
        except Exception as e:
            xai_res.status = "failed"
            xai_res.error_message = str(e)

    elif method == "gradcam_plusplus":
        try:
            start_time = time.time()
            heatmap_pp, cam_pp_meta = gradcam_service.generate_gradcam_plusplus(image_path, target_class_idx, return_metadata=True)
            if heatmap_pp is not None:
                orig_bgr = cv2.imread(image_path)
                orig_h, orig_w = orig_bgr.shape[:2] if orig_bgr is not None else (224, 224)

                colored_heatmap_pp = gradcam_service.generate_colored_heatmap(heatmap_pp, target_size=(orig_w, orig_h))
                heatmap_pp_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_pp_heatmap.png")
                cv2.imwrite(heatmap_pp_path, colored_heatmap_pp)

                overlay_pp = gradcam_service.overlay_heatmap_on_image(image_path, heatmap_pp, alpha=0.45)
                overlay_pp_path = os.path.join(settings.ANALYSIS_FOLDER, f"{analysis_id}_gradcam_pp_overlay.png") if overlay_pp is not None else None
                if overlay_pp is not None:
                    cv2.imwrite(overlay_pp_path, cv2.cvtColor(overlay_pp, cv2.COLOR_RGB2BGR))

                xai_res.status = "completed"
                xai_res.heatmap_path = heatmap_pp_path
                xai_res.overlay_path = overlay_pp_path
                xai_res.processing_time_seconds = time.time() - start_time
                xai_res.error_message = None
                xai_res.parameters = {
                    "target_class": target_class_name,
                    "target_class_idx": target_class_idx,
                    "model_version": analysis.model_version,
                    "target_layer": cam_pp_meta.get("target_layer", "block5_conv3"),
                    "input_dimensions": [orig_w, orig_h],
                    "heatmap_dimensions": cam_pp_meta.get("activation_shape", [1, 14, 14, 512])[1:3],
                    "weighting": "Chattopadhay et al. (2018) Eq. 19 logit reduction",
                    "normalization": "min-max non-negative ReLU",
                    "colormap": "JET (Deep Blue=0, Cyan, Yellow, Red=Max)",
                    "overlay_alpha": 0.45,
                    "validation_status": "valid" if not cam_pp_meta.get("is_constant") else "degenerate_constant_map",
                    "attribution_stats": {
                        "min": cam_pp_meta.get("raw_min"),
                        "max": cam_pp_meta.get("raw_max"),
                        "mean": cam_pp_meta.get("raw_mean"),
                        "std": cam_pp_meta.get("raw_std")
                    },
                    "warnings": "Attribution map is effectively constant or zero." if cam_pp_meta.get("is_constant") else None
                }
            else:
                xai_res.status = "failed"
                xai_res.error_message = "Grad-CAM++ generation failed."
        except Exception as e:
            xai_res.status = "failed"
            xai_res.error_message = str(e)

    db.commit()
    db.refresh(xai_res)
    return xai_res


@router.get("/analysis/{analysis_id}/reliability", response_model=AnalysisResponse)
async def get_reliability_results(analysis_id: str, db: Session = Depends(get_db)):
    """Retrieve reliability and robustness assessment results."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis


@router.get("/analysis/{analysis_id}/status")
async def get_analysis_status(analysis_id: str, db: Session = Depends(get_db)):
    """Retrieve status of analysis, explanations, and reliability evaluations."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    xai_status = {x.method_name: x.status for x in analysis.xai_results}
    rel_status = {r.metric_name: r.status for r in analysis.reliability_results}

    return {
        "analysis_id": analysis.id,
        "analysis_status": analysis.status,
        "predicted_class": analysis.predicted_class,
        "confidence": analysis.confidence,
        "xai_status": xai_status,
        "reliability_status": rel_status,
        "has_report": analysis.report is not None
    }


@router.get("/artifacts/{filename}")
@router.get("/analysis/{analysis_id}/artifacts/{filename}")
async def serve_artifact(filename: str, analysis_id: Optional[str] = None):
    """Directly serve an artifact file (heatmap, overlay, visualization, upload)."""
    # Look in stored_analyses folder
    candidate = os.path.join(settings.ANALYSIS_FOLDER, filename)
    if os.path.exists(candidate):
        return FileResponse(candidate, media_type="image/png")

    # Look in upload folder
    candidate_upload = os.path.join(settings.UPLOAD_FOLDER, filename)
    if os.path.exists(candidate_upload):
        ext = os.path.splitext(filename)[1].lower()
        media = "image/jpeg" if ext in [".jpg", ".jpeg"] else "image/png"
        return FileResponse(candidate_upload, media_type=media)

    raise HTTPException(status_code=404, detail="Artifact file not found")


# ============================================================================
# Scientific Explanation Engine & Anatomical Context Endpoints
# ============================================================================

@router.get("/analysis/{analysis_id}/scientific-explanation", response_model=ScientificExplanationResponse)
async def get_scientific_explanation(
    analysis_id: str,
    target_class_idx: Optional[int] = Query(None, description="Optional target class index (0-3)"),
    db: Session = Depends(get_db)
):
    """Retrieve or compute the scientific explanation, anatomical context, and evidence table."""
    expl = scientific_explanation_service.generate_or_get_scientific_explanation(
        db=db,
        analysis_id=analysis_id,
        target_class_idx=target_class_idx,
        force_refresh=False
    )
    if not expl:
        raise HTTPException(status_code=404, detail="Analysis not found or could not generate explanation")
    return expl


@router.post("/analysis/{analysis_id}/scientific-explanation/refresh", response_model=ScientificExplanationResponse)
async def refresh_scientific_explanation(
    analysis_id: str,
    target_class_idx: Optional[int] = Query(None, description="Optional target class index (0-3)"),
    db: Session = Depends(get_db)
):
    """Force re-quantification and synthesis of scientific explanation from latest heatmaps & audits."""
    expl = scientific_explanation_service.generate_or_get_scientific_explanation(
        db=db,
        analysis_id=analysis_id,
        target_class_idx=target_class_idx,
        force_refresh=True
    )
    if not expl:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return expl


@router.get("/medical-references/{class_name}", response_model=AnatomicalContextData)
async def get_medical_references(
    class_name: str,
    query: Optional[str] = Query(None, description="Optional search query to filter key claims or literature references")
):
    """Retrieve verified medical literature and anatomical reference catalogue for a tumor category."""
    class_key = class_name.lower().replace(" ", "")
    ref_data = VERIFIED_MEDICAL_REFERENCES.get(class_key)
    if not ref_data:
        raise HTTPException(status_code=404, detail=f"No medical reference data found for class: {class_name}")

    if query:
        q = query.lower()
        filtered_refs = [
            r for r in ref_data.get("verified_references", [])
            if q in r["title"].lower() or q in r["key_claim"].lower() or q in r["source_name"].lower()
        ]
        res = dict(ref_data)
        res["verified_references"] = filtered_refs if filtered_refs else ref_data.get("verified_references", [])
        return res

    return ref_data


@router.get("/analysis/{analysis_id}/anatomical-comparison")
async def get_anatomical_comparison(
    analysis_id: str,
    db: Session = Depends(get_db)
):
    """Retrieve anatomical comparison status and metrics."""
    expl = scientific_explanation_service.generate_or_get_scientific_explanation(
        db=db,
        analysis_id=analysis_id,
        force_refresh=False
    )
    if not expl:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return expl.anatomical_comparison


@router.post("/analysis/{analysis_id}/anatomical-comparison", response_model=ScientificExplanationResponse)
async def perform_anatomical_comparison(
    analysis_id: str,
    payload: AnatomicalComparisonRequest,
    db: Session = Depends(get_db)
):
    """
    Perform Mode 1 annotation-supported anatomical comparison using a provided lesion mask or bounding box.
    Calculates authentic IoU, Dice, mass-in-lesion, and centroid distance against the genuine model heatmap.
    """
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    mask_array = None
    # 1. Parse bounding box if provided [xmin, ymin, xmax, ymax]
    if payload.bounding_box and len(payload.bounding_box) == 4:
        img_bgr = cv2.imread(analysis.stored_image_path) if analysis.stored_image_path and os.path.exists(analysis.stored_image_path) else None
        h, w = img_bgr.shape[:2] if img_bgr is not None else (224, 224)
        mask_array = np.zeros((h, w), dtype=np.uint8)
        xmin, ymin, xmax, ymax = payload.bounding_box
        xmin = max(0, min(w - 1, int(xmin)))
        xmax = max(0, min(w, int(xmax)))
        ymin = max(0, min(h - 1, int(ymin)))
        ymax = max(0, min(h, int(ymax)))
        mask_array[ymin:ymax, xmin:xmax] = 255

    # 2. Parse base64 binary mask if provided
    elif payload.annotation_mask_base64:
        try:
            raw_b64 = payload.annotation_mask_base64
            if "," in raw_b64:
                raw_b64 = raw_b64.split(",")[1]
            img_bytes = base64.b64decode(raw_b64)
            nparr = np.frombuffer(img_bytes, np.uint8)
            decoded = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
            if decoded is not None:
                mask_array = decoded
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to decode base64 mask: {str(e)}")

    expl = scientific_explanation_service.generate_or_get_scientific_explanation(
        db=db,
        analysis_id=analysis_id,
        annotation_mask=mask_array,
        annotation_provenance=payload.provenance or payload.annotation_name or "User ROI Mask",
        force_refresh=True
    )
    return expl
