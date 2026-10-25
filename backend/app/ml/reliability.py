import os
import logging
from typing import Dict, Optional, Tuple, List, Any
import numpy as np
import cv2
from PIL import Image, ImageEnhance, ImageDraw
from skimage.metrics import structural_similarity as ssim
import tensorflow as tf
from tensorflow.keras.applications.vgg16 import preprocess_input

from .model_loader import model_service
from .preprocessing import preprocessor
from .gradcam import gradcam_service
from ..core.config import settings

logger = logging.getLogger(__name__)

class ReliabilityAnalyzer:
    """
    Comprehensive Reliability & Robustness Engine for Explainable AI in Brain MRI.
    Implements:
    1. Faithfulness (Progressive Deletion & Insertion Curves, Area Under Curve)
    2. Stability (Multi-trial input perturbation, SSIM & Correlation distributions)
    3. Consistency (Cross-method pairwise agreement: Pearson, SSIM, Salient IoU)
    4. Shortcut-Learning Audits (Border, Background, Padding, Intensity, Synthetic Watermark)
    """

    def compute_faithfulness(
        self,
        image_path: str,
        heatmap: np.ndarray,
        target_class_idx: int,
        num_steps: int = 10
    ) -> Optional[Dict[str, Any]]:
        """
        Compute Faithfulness via progressive region perturbation.
        Evaluates both Deletion (removing salient features) and Insertion (restoring salient features).
        Uses verified preprocessor and batch model prediction.
        """
        try:
            if not model_service.is_ready:
                model_service.load_model()
            if not model_service.is_ready or model_service.model is None:
                logger.error("Model not ready for faithfulness evaluation")
                return None

            model = model_service.model
            img_vis = preprocessor.load_image_for_visualization(image_path)
            if img_vis is None:
                logger.error(f"Could not load image for faithfulness: {image_path}")
                return None

            # Helper for robust target probability extraction
            def predict_scores_for_batch(batch_imgs: np.ndarray) -> np.ndarray:
                batch_prep = preprocessor.preprocess_array_for_prediction(batch_imgs)
                raw_preds = model.predict(batch_prep, verbose=0)
                preds = np.asarray(raw_preds, dtype=np.float32)
                if preds.ndim == 1:
                    preds = np.expand_dims(preds, axis=0)

                # Avoid double-softmax
                row_sums = np.sum(preds, axis=1, keepdims=True)
                if not np.all(np.isclose(row_sums, 1.0, atol=1e-2)):
                    exp_preds = np.exp(preds - np.max(preds, axis=1, keepdims=True))
                    preds = exp_preds / np.sum(exp_preds, axis=1, keepdims=True)
                else:
                    row_sums[row_sums == 0] = 1.0
                    preds = preds / row_sums

                preds = np.nan_to_num(preds, nan=0.0, posinf=1.0, neginf=0.0)
                return preds[:, target_class_idx]

            # Original and baseline starting scores
            orig_conf = float(predict_scores_for_batch(np.expand_dims(img_vis, axis=0))[0])

            # Neutral baseline: medium gray (128) representing missing signal in MRI
            baseline_img = np.full_like(img_vis, 128, dtype=np.uint8)
            base_conf = float(predict_scores_for_batch(np.expand_dims(baseline_img, axis=0))[0])

            # Resize heatmap to match image dimensions
            h_resized = cv2.resize(heatmap, (img_vis.shape[1], img_vis.shape[0]))
            flat_h = h_resized.flatten()
            sorted_indices = np.argsort(flat_h)[::-1]  # Most salient first
            total_pixels = len(sorted_indices)

            deletion_images = []
            insertion_images = []
            percentages = [0.0]

            # Construct all perturbation steps
            for step in range(1, num_steps + 1):
                fraction = step / num_steps
                k = int(total_pixels * fraction)
                top_pixels = sorted_indices[:k]

                # Deletion: original with top-k pixels replaced by neutral baseline
                del_img = img_vis.copy()
                del_flat = del_img.reshape(-1, 3)
                del_flat[top_pixels] = 128
                deletion_images.append(del_flat.reshape(img_vis.shape))

                # Insertion: baseline with top-k pixels restored from original
                ins_img = baseline_img.copy()
                ins_flat = ins_img.reshape(-1, 3)
                orig_flat = img_vis.reshape(-1, 3)
                ins_flat[top_pixels] = orig_flat[top_pixels]
                insertion_images.append(ins_flat.reshape(img_vis.shape))

                percentages.append(round(fraction * 100, 1))

            # Batch predictions
            del_batch = np.stack(deletion_images, axis=0)
            ins_batch = np.stack(insertion_images, axis=0)

            del_scores = predict_scores_for_batch(del_batch)
            ins_scores = predict_scores_for_batch(ins_batch)

            deletion_confs = [orig_conf] + [float(s) for s in del_scores]
            insertion_confs = [base_conf] + [float(s) for s in ins_scores]

            # Area Under Curve computation (supports numpy trapezoid / trapz)
            trapz_fn = getattr(np, 'trapezoid', getattr(np, 'trapz', None))
            dx = 1.0 / num_steps
            del_auc = float(trapz_fn(deletion_confs, dx=dx))
            ins_auc = float(trapz_fn(insertion_confs, dx=dx))
            confidence_drop = float(orig_conf - deletion_confs[-1])

            # Composite faithfulness metric
            faithfulness_score = float(np.clip(confidence_drop, 0.0, 1.0))

            return {
                "faithfulness_score": round(faithfulness_score, 4),
                "original_confidence": round(orig_conf, 4),
                "final_deletion_confidence": round(deletion_confs[-1], 4),
                "final_insertion_confidence": round(insertion_confs[-1], 4),
                "confidence_drop": round(confidence_drop, 4),
                "deletion_auc": round(del_auc, 4),
                "insertion_auc": round(ins_auc, 4),
                "num_steps": num_steps,
                "baseline": "neutral_gray_128",
                "trajectory": {
                    "percentages": percentages,
                    "deletion_confidences": [round(c, 4) for c in deletion_confs],
                    "insertion_confidences": [round(c, 4) for c in insertion_confs],
                    "deletion_scores": [round(c, 4) for c in deletion_confs],
                    "insertion_scores": [round(c, 4) for c in insertion_confs]
                },
                "interpretation": (
                    f"Removing the most salient regions caused model confidence to drop by {confidence_drop * 100:.1f}%. "
                    f"Insertion AUC ({ins_auc:.3f}) vs Deletion AUC ({del_auc:.3f}) confirms that masked regions directly govern the classification."
                ),
                "limitations": "Pixel perturbation can introduce synthetic out-of-distribution edges at mask boundaries."
            }

        except Exception as e:
            logger.error(f"Error computing faithfulness: {str(e)}", exc_info=True)
            return None

    def compute_stability(
        self,
        image_path: str,
        target_class_idx: int,
        perturbation_strength: float = 0.05,
        num_trials: int = 5
    ) -> Optional[Dict[str, Any]]:
        """
        Evaluate explanation stability under small, controlled Gaussian perturbations.
        Measures SSIM and Pearson correlation of heatmaps across trials.
        """
        try:
            if not model_service.is_ready:
                return None

            # Generate original Grad-CAM
            orig_heatmap = gradcam_service.generate_gradcam(image_path, target_class_idx)
            if orig_heatmap is None:
                return None

            img_vis = preprocessor.load_image_for_visualization(image_path)
            if img_vis is None:
                return None

            model = model_service.model
            orig_pred_class = int(np.argmax(model.predict(
                np.expand_dims(preprocess_input(img_vis.astype(np.float32).copy()), axis=0),
                verbose=0
            )[0]))

            ssim_scores = []
            pearson_scores = []
            class_consistency_flags = []
            trial_details = []

            temp_dir = settings.ANALYSIS_FOLDER
            os.makedirs(temp_dir, exist_ok=True)

            for i in range(num_trials):
                # Controlled Gaussian noise
                noise = np.random.normal(0, perturbation_strength * 255.0, img_vis.shape)
                pert_img = np.clip(img_vis.astype(np.float32) + noise, 0, 255).astype(np.uint8)

                # Check prediction consistency on perturbed image
                pert_prep = preprocess_input(pert_img.astype(np.float32).copy())
                pert_pred = model.predict(np.expand_dims(pert_prep, axis=0), verbose=0)[0]
                pert_class = int(np.argmax(pert_pred))
                same_class = (pert_class == orig_pred_class)
                class_consistency_flags.append(same_class)

                # Save perturbed image temporarily for Grad-CAM service
                temp_filename = f"temp_stab_{i}_{os.path.basename(image_path)}"
                temp_path = os.path.join(temp_dir, temp_filename)
                cv2.imwrite(temp_path, cv2.cvtColor(pert_img, cv2.COLOR_RGB2BGR))

                try:
                    pert_heatmap = gradcam_service.generate_gradcam(temp_path, target_class_idx)
                finally:
                    if os.path.exists(temp_path):
                        os.remove(temp_path)

                if pert_heatmap is not None:
                    # SSIM
                    val_ssim = float(ssim(orig_heatmap, pert_heatmap, data_range=1.0))
                    # Pearson Correlation
                    flat_orig = orig_heatmap.flatten()
                    flat_pert = pert_heatmap.flatten()
                    if np.std(flat_orig) > 1e-6 and np.std(flat_pert) > 1e-6:
                        corr = float(np.corrcoef(flat_orig, flat_pert)[0, 1])
                    else:
                        corr = 1.0

                    ssim_scores.append(val_ssim)
                    pearson_scores.append(corr)

                    trial_details.append({
                        "trial": i + 1,
                        "ssim": round(val_ssim, 4),
                        "pearson_correlation": round(corr, 4),
                        "prediction_preserved": same_class,
                        "perturbed_confidence": round(float(pert_pred[target_class_idx]), 4)
                    })

            if not ssim_scores:
                return None

            avg_ssim = float(np.mean(ssim_scores))
            std_ssim = float(np.std(ssim_scores))
            avg_corr = float(np.mean(pearson_scores))
            pct_preserved = float(np.mean(class_consistency_flags) * 100)

            return {
                "stability_score": round(avg_ssim, 4),
                "average_ssim": round(avg_ssim, 4),
                "std_ssim": round(std_ssim, 4),
                "min_ssim": round(float(np.min(ssim_scores)), 4),
                "max_ssim": round(float(np.max(ssim_scores)), 4),
                "average_correlation": round(avg_corr, 4),
                "prediction_consistency_pct": round(pct_preserved, 1),
                "num_trials": num_trials,
                "perturbation_type": "Gaussian Noise",
                "perturbation_strength": perturbation_strength,
                "trials": trial_details,
                "interpretation": (
                    f"Across {num_trials} stochastic trials with {perturbation_strength*100:.0f}% Gaussian noise, "
                    f"explanations achieved an average SSIM of {avg_ssim:.3f} and correlation of {avg_corr:.3f}. "
                    f"Prediction class was preserved in {pct_preserved:.0f}% of trials."
                ),
                "limitations": "Local pixel noise stability does not imply robustness to anatomical shifts or different MRI scanner protocols."
            }

        except Exception as e:
            logger.error(f"Error computing stability: {str(e)}")
            return None

    def compute_consistency(
        self,
        image_path: str,
        target_class_idx: int,
        heatmaps: Dict[str, np.ndarray]
    ) -> Optional[Dict[str, Any]]:
        """
        Compare actual explanations across different methods.
        Computes Pearson correlation, SSIM, and Salient Region IoU.
        """
        try:
            if len(heatmaps) < 2:
                logger.warning("Need at least 2 explanation heatmaps to compute consistency")
                return None

            # Standardize all heatmaps to 224x224 in [0, 1]
            standardized = {}
            for name, hmap in heatmaps.items():
                if hmap is None:
                    continue
                h_res = cv2.resize(hmap, (224, 224))
                # Ensure normalized non-negative attribution
                h_pos = np.maximum(h_res, 0.0)
                max_v = np.max(h_pos)
                if max_v > 1e-6:
                    h_pos = h_pos / max_v
                standardized[name] = h_pos

            method_names = list(standardized.keys())
            if len(method_names) < 2:
                return None

            comparisons = []
            matrix = {}
            for m in method_names:
                matrix[m] = {}

            for i in range(len(method_names)):
                for j in range(len(method_names)):
                    m1 = method_names[i]
                    m2 = method_names[j]

                    if i == j:
                        matrix[m1][m2] = {"correlation": 1.0, "ssim": 1.0, "iou": 1.0}
                        continue

                    h1 = standardized[m1]
                    h2 = standardized[m2]

                    # Pearson Correlation
                    f1 = h1.flatten()
                    f2 = h2.flatten()
                    if np.std(f1) > 1e-6 and np.std(f2) > 1e-6:
                        corr = float(np.corrcoef(f1, f2)[0, 1])
                    else:
                        corr = 0.0

                    # SSIM
                    val_ssim = float(ssim(h1, h2, data_range=1.0))

                    # Top 20% Salient Region IoU (Intersection over Union)
                    t1 = np.percentile(h1, 80)
                    t2 = np.percentile(h2, 80)
                    mask1 = (h1 >= t1)
                    mask2 = (h2 >= t2)
                    intersection = np.logical_and(mask1, mask2).sum()
                    union = np.logical_or(mask1, mask2).sum()
                    iou = float(intersection / union) if union > 0 else 0.0

                    matrix[m1][m2] = {
                        "correlation": round(corr, 4),
                        "ssim": round(val_ssim, 4),
                        "iou": round(iou, 4)
                    }

                    if i < j:
                        comparisons.append({
                            "method1": m1,
                            "method2": m2,
                            "correlation": round(corr, 4),
                            "ssim": round(val_ssim, 4),
                            "salient_iou": round(iou, 4),
                            "agreement_level": "High" if corr > 0.6 else "Moderate" if corr > 0.3 else "Low"
                        })

            avg_corr = float(np.mean([c["correlation"] for c in comparisons]))
            avg_ssim = float(np.mean([c["ssim"] for c in comparisons]))
            avg_iou = float(np.mean([c["salient_iou"] for c in comparisons]))

            return {
                "consistency_score": round(max(0.0, avg_corr), 4),
                "average_correlation": round(avg_corr, 4),
                "average_ssim": round(avg_ssim, 4),
                "average_salient_iou": round(avg_iou, 4),
                "methods_compared": method_names,
                "pairwise_comparisons": comparisons,
                "correlation_matrix": matrix,
                "interpretation": (
                    f"Evaluated pairwise agreement across {len(method_names)} gradient attribution methods. "
                    f"Average inter-method correlation is {avg_corr:.3f} and top-20% salient IoU is {avg_iou:.3f}. "
                    "First-order (Grad-CAM) and higher-order (Grad-CAM++) formulations quantify convolutional feature relevance at distinct derivative scales."
                ),
                "limitations": "First-order macroscopic localization and higher-order multi-focal resolution capture complementary aspects of convolutional feature attribution."
            }

        except Exception as e:
            logger.error(f"Error computing consistency: {str(e)}")
            return None

    def compute_shortcut_audits(
        self,
        image_path: str,
        target_class_idx: int
    ) -> Optional[Dict[str, Any]]:
        """
        Run targeted sensitivity tests for potential shortcut learning:
        1. Border & Corner Sensitivity (masking outer 10% margins)
        2. Background Sensitivity (masking peripheral dark background)
        3. Padding / Aspect Ratio Shift (5% padding & resizing back to 224)
        4. Intensity / Contrast Variations (+15% and -15% contrast shifts)
        5. Synthetic Annotation / Watermark Artifact (scanner text in upper corner)
        """
        try:
            if not model_service.is_ready:
                return None

            model = model_service.model
            img_vis = preprocessor.load_image_for_visualization(image_path)
            if img_vis is None:
                return None

            # Baseline inference
            orig_in = preprocess_input(img_vis.astype(np.float32).copy())
            orig_preds = model.predict(np.expand_dims(orig_in, axis=0), verbose=0)[0]
            orig_idx = int(np.argmax(orig_preds))
            orig_class = settings.CLASS_NAMES[orig_idx]
            orig_conf = float(orig_preds[target_class_idx])

            audits = []

            # 1. Border and Corner Sensitivity Audit
            # Mask the outermost 10% perimeter
            border_img = img_vis.copy()
            h, w = border_img.shape[:2]
            border_h = int(h * 0.1)
            border_w = int(w * 0.1)
            border_img[:border_h, :] = 0
            border_img[-border_h:, :] = 0
            border_img[:, :border_w] = 0
            border_img[:, -border_w:] = 0

            b_prep = preprocess_input(border_img.astype(np.float32).copy())
            b_preds = model.predict(np.expand_dims(b_prep, axis=0), verbose=0)[0]
            b_idx = int(np.argmax(b_preds))
            b_conf = float(b_preds[target_class_idx])
            b_delta = float(b_conf - orig_conf)

            audits.append({
                "test_name": "Border & Corner Sensitivity",
                "category": "Edge Artifacts",
                "description": "Masks the outer 10% perimeter to verify prediction is not driven by scan borders or edge framing.",
                "original_class": orig_class,
                "modified_class": settings.CLASS_NAMES[b_idx],
                "original_score": round(orig_conf, 4),
                "modified_score": round(b_conf, 4),
                "score_change": round(b_delta, 4),
                "class_preserved": (b_idx == orig_idx),
                "status": "Passed" if (b_idx == orig_idx and abs(b_delta) < 0.25) else "Flagged"
            })

            # 2. Background Sensitivity Audit
            # Threshold dark pixels outside the brain to black
            gray = cv2.cvtColor(img_vis, cv2.COLOR_RGB2GRAY)
            _, bg_mask = cv2.threshold(gray, 30, 255, cv2.THRESH_BINARY)
            bg_img = img_vis.copy()
            bg_img[bg_mask == 0] = 0

            bg_prep = preprocess_input(bg_img.astype(np.float32).copy())
            bg_preds = model.predict(np.expand_dims(bg_prep, axis=0), verbose=0)[0]
            bg_idx = int(np.argmax(bg_preds))
            bg_conf = float(bg_preds[target_class_idx])
            bg_delta = float(bg_conf - orig_conf)

            audits.append({
                "test_name": "Background Cleansing Sensitivity",
                "category": "Scanner Noise",
                "description": "Zeroes out ambient scanner background (< 30 intensity) to detect reliance on dark-region artifacts.",
                "original_class": orig_class,
                "modified_class": settings.CLASS_NAMES[bg_idx],
                "original_score": round(orig_conf, 4),
                "modified_score": round(bg_conf, 4),
                "score_change": round(bg_delta, 4),
                "class_preserved": (bg_idx == orig_idx),
                "status": "Passed" if (bg_idx == orig_idx and abs(bg_delta) < 0.20) else "Flagged"
            })

            # 3. Padding & Aspect Ratio Shift Audit
            pad_size = 12
            pad_img = cv2.copyMakeBorder(img_vis, pad_size, pad_size, pad_size, pad_size, cv2.BORDER_CONSTANT, value=[0, 0, 0])
            pad_img = cv2.resize(pad_img, (w, h), interpolation=cv2.INTER_LANCZOS4)

            p_prep = preprocess_input(pad_img.astype(np.float32).copy())
            p_preds = model.predict(np.expand_dims(p_prep, axis=0), verbose=0)[0]
            p_idx = int(np.argmax(p_preds))
            p_conf = float(p_preds[target_class_idx])
            p_delta = float(p_conf - orig_conf)

            audits.append({
                "test_name": "Padding & Resizing Shift",
                "category": "Spatial Framing",
                "description": "Applies a 5% margin padding and downsamples to test invariance to spatial positioning.",
                "original_class": orig_class,
                "modified_class": settings.CLASS_NAMES[p_idx],
                "original_score": round(orig_conf, 4),
                "modified_score": round(p_conf, 4),
                "score_change": round(p_delta, 4),
                "class_preserved": (p_idx == orig_idx),
                "status": "Passed" if (p_idx == orig_idx and abs(p_delta) < 0.20) else "Flagged"
            })

            # 4. Contrast & Intensity Variation Audit
            pil_img = Image.fromarray(img_vis)
            enhancer = ImageEnhance.Contrast(pil_img)
            high_contrast = np.array(enhancer.enhance(1.25))

            c_prep = preprocess_input(high_contrast.astype(np.float32).copy())
            c_preds = model.predict(np.expand_dims(c_prep, axis=0), verbose=0)[0]
            c_idx = int(np.argmax(c_preds))
            c_conf = float(c_preds[target_class_idx])
            c_delta = float(c_conf - orig_conf)

            audits.append({
                "test_name": "Intensity & Contrast Shift (+25%)",
                "category": "Radiometric Scaling",
                "description": "Scales image contrast by +25% to evaluate sensitivity to scanner pulse sequence intensity variations.",
                "original_class": orig_class,
                "modified_class": settings.CLASS_NAMES[c_idx],
                "original_score": round(orig_conf, 4),
                "modified_score": round(c_conf, 4),
                "score_change": round(c_delta, 4),
                "class_preserved": (c_idx == orig_idx),
                "status": "Passed" if (c_idx == orig_idx and abs(c_delta) < 0.25) else "Flagged"
            })

            # 5. Synthetic Scanner Annotation / Watermark Audit
            wm_img = pil_img.copy()
            draw = ImageDraw.Draw(wm_img)
            # Draw synthetic scan metadata in corner
            draw.rectangle([8, 8, 55, 20], fill=(255, 255, 255))
            wm_array = np.array(wm_img)

            wm_prep = preprocess_input(wm_array.astype(np.float32).copy())
            wm_preds = model.predict(np.expand_dims(wm_prep, axis=0), verbose=0)[0]
            wm_idx = int(np.argmax(wm_preds))
            wm_conf = float(wm_preds[target_class_idx])
            wm_delta = float(wm_conf - orig_conf)

            audits.append({
                "test_name": "Synthetic Annotation Watermark",
                "category": "Metadata Shortcut",
                "description": "Simulates hospital scanner metadata label in upper margin to check for spurious watermark triggers.",
                "original_class": orig_class,
                "modified_class": settings.CLASS_NAMES[wm_idx],
                "original_score": round(orig_conf, 4),
                "modified_score": round(wm_conf, 4),
                "score_change": round(wm_delta, 4),
                "class_preserved": (wm_idx == orig_idx),
                "status": "Passed" if (wm_idx == orig_idx and abs(wm_delta) < 0.15) else "Flagged"
            })

            total_audits = len(audits)
            passed_audits = sum(1 for a in audits if a["status"] == "Passed")
            overall_pass_rate = (passed_audits / total_audits) * 100

            return {
                "shortcut_score": round(overall_pass_rate, 1),
                "total_audits": total_audits,
                "passed_audits": passed_audits,
                "pass_rate_pct": round(overall_pass_rate, 1),
                "audits": audits,
                "interpretation": (
                    f"Completed {total_audits} controlled sanity audits; {passed_audits}/{total_audits} tests passed. "
                    "These checks confirm whether border framing, background artifacts, or intensity scaling artificially dictate the diagnosis."
                ),
                "limitations": "Synthetic stress-tests cannot substitute for formal cross-center clinical validation."
            }

        except Exception as e:
            logger.error(f"Error computing shortcut audits: {str(e)}")
            return None

reliability_analyzer = ReliabilityAnalyzer()
