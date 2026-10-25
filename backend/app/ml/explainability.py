import os
import logging
from typing import Optional, Tuple, Dict, Any
import numpy as np
import cv2
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from PIL import Image

import tensorflow as tf
import keras
from tensorflow.keras.applications.vgg16 import preprocess_input

from .model_loader import model_service
from .preprocessing import preprocessor
from ..core.config import settings

logger = logging.getLogger(__name__)

# Compatibility patch for SHAP GradientExplainer in Keras 3 / TF 2.16+
def _patch_keras_backend_for_shap():
    try:
        import keras._tf_keras.keras.backend as b
        if not hasattr(b, 'learning_phase'):
            b.learning_phase = lambda: 0
        if not hasattr(b, 'set_learning_phase'):
            b.set_learning_phase = lambda x: None
    except Exception:
        pass

    for mod in [tf.keras.backend, getattr(keras, 'backend', None)]:
        if mod is not None:
            if not hasattr(mod, 'learning_phase'):
                setattr(mod, 'learning_phase', lambda: 0)
            if not hasattr(mod, 'set_learning_phase'):
                setattr(mod, 'set_learning_phase', lambda x: None)

_patch_keras_backend_for_shap()


class SHAPService:
    """Implements SHAP explanations for image classification."""

    def generate_shap_explanation(
        self,
        image_path: str,
        target_class_idx: int,
        num_samples: int = 15
    ) -> Optional[Tuple[np.ndarray, np.ndarray, Dict[str, Any]]]:
        """
        Generate SHAP explanation for the given image and target class.
        Returns (signed_attributions, original_image, metadata).
        signed_attributions is shape (224, 224) with values in [-1.0, 1.0].
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready for SHAP")
                return None

            _patch_keras_backend_for_shap()
            import shap

            original_img = preprocessor.load_image_for_visualization(image_path)
            img_preprocessed = preprocessor.preprocess_for_prediction(image_path)
            if original_img is None or img_preprocessed is None:
                return None

            model = model_service.model

            # Use a zero baseline representing dark background reference
            background = np.zeros((1, 224, 224, 3), dtype=np.float32)

            logger.info(f"Generating SHAP GradientExplainer with {num_samples} samples for class {target_class_idx}")
            explainer = shap.GradientExplainer(model, background)
            shap_values = explainer.shap_values(img_preprocessed, nsamples=num_samples)

            # shap_values is a list of length num_classes, each of shape (1, 224, 224, 3)
            if isinstance(shap_values, list):
                if target_class_idx < len(shap_values):
                    raw_attr = shap_values[target_class_idx][0]
                else:
                    raw_attr = shap_values[0][0]
            else:
                raw_attr = shap_values[0, :, :, :, target_class_idx]

            # Aggregate across channels preserving sign: mean channel contribution
            signed_attr = np.mean(raw_attr, axis=-1)

            # Normalize to [-1.0, 1.0]
            max_abs = np.max(np.abs(signed_attr))
            if max_abs > 1e-8:
                signed_attr = signed_attr / max_abs
            else:
                signed_attr = np.zeros_like(signed_attr)

            positive_fraction = float(np.mean(signed_attr > 0.1))
            negative_fraction = float(np.mean(signed_attr < -0.1))

            meta = {
                "explainer": "GradientExplainer",
                "samples": num_samples,
                "target_class_idx": target_class_idx,
                "positive_attribution_fraction": positive_fraction,
                "negative_attribution_fraction": negative_fraction,
                "min_attribution": float(np.min(signed_attr)),
                "max_attribution": float(np.max(signed_attr))
            }

            logger.info("SHAP explanation computed successfully")
            return signed_attr, original_img, meta

        except Exception as e:
            logger.error(f"Error generating SHAP explanation: {str(e)}")
            return None

    def save_shap_visualization(
        self,
        output_path: str,
        original_img: np.ndarray,
        signed_attr: np.ndarray,
        target_class_name: str
    ) -> bool:
        """Saves a multi-panel SHAP attribution figure."""
        try:
            fig, axes = plt.subplots(1, 3, figsize=(15, 5), dpi=150)

            # Panel 1: Original MRI
            axes[0].imshow(original_img)
            axes[0].set_title("Original MRI", fontsize=12, fontweight="bold")
            axes[0].axis("off")

            # Panel 2: Signed Pixel Attribution (Red = Positive / Toward Class, Blue = Negative)
            im2 = axes[1].imshow(signed_attr, cmap="RdBu_r", vmin=-1.0, vmax=1.0)
            axes[1].set_title(f"SHAP Attribution ({target_class_name.capitalize()})", fontsize=12, fontweight="bold")
            axes[1].axis("off")
            cbar = plt.colorbar(im2, ax=axes[1], fraction=0.046, pad=0.04)
            cbar.set_label("Shapley Value Contribution", fontsize=9)

            # Panel 3: Positive Saliency Overlay
            pos_attr = np.maximum(signed_attr, 0.0)
            pos_resized = cv2.resize(pos_attr, (original_img.shape[1], original_img.shape[0]))
            pos_colored = cv2.applyColorMap(np.uint8(255 * pos_resized), cv2.COLORMAP_HOT)
            pos_colored = cv2.cvtColor(pos_colored, cv2.COLOR_BGR2RGB)
            overlay = cv2.addWeighted(original_img, 0.6, pos_colored, 0.4, 0)
            axes[2].imshow(overlay)
            axes[2].set_title("Positive Evidence Overlay", fontsize=12, fontweight="bold")
            axes[2].axis("off")

            plt.tight_layout()
            plt.savefig(output_path, bbox_inches="tight")
            plt.close(fig)
            return True
        except Exception as e:
            logger.error(f"Failed to save SHAP figure: {str(e)}")
            return False


class LIMEService:
    """Implements LIME explanations for image classification."""

    def generate_lime_explanation(
        self,
        image_path: str,
        target_class_idx: int,
        num_samples: int = 60,
        num_features: int = 8
    ) -> Optional[Tuple[np.ndarray, np.ndarray, np.ndarray, Dict[str, Any]]]:
        """
        Generate authentic LIME explanation for the given image and target class.
        Returns (saliency_mask, boundary_overlay_img, original_img, metadata).
        saliency_mask is shape (224, 224) in [0.0, 1.0].
        original_img is shape (224, 224, 3) uint8.
        """
        try:
            if not model_service.is_ready:
                model_service.load_model()
            if not model_service.is_ready or model_service.model is None:
                logger.error("VGG16 model not ready for LIME explanation")
                return None

            from lime import lime_image
            from skimage.segmentation import mark_boundaries

            original_img = preprocessor.load_image_for_visualization(image_path)
            if original_img is None:
                logger.error(f"Failed to load image for LIME visualization: {image_path}")
                return None

            model = model_service.model

            # Robust LIME prediction adapter reusing verified VGG16 preprocessing pipeline
            def predict_fn(images: np.ndarray) -> np.ndarray:
                """
                LIME prediction adapter.
                Accepts batch of perturbed images (N, 224, 224, 3) in [0, 255].
                Applies standard VGG16 ImageNet preprocessing to each image in batch.
                Returns finite (N, 4) probability array matching trained class indices.
                """
                if images is None or len(images) == 0:
                    return np.zeros((0, len(settings.CLASS_NAMES)), dtype=np.float32)

                # Preprocess batch with unified ImagePreprocessor
                batch = preprocessor.preprocess_array_for_prediction(images)

                # Batch model inference
                raw_preds = model.predict(batch, verbose=0)
                preds = np.asarray(raw_preds, dtype=np.float32)

                if preds.ndim == 1:
                    preds = np.expand_dims(preds, axis=0)

                # Ensure every value is finite
                preds = np.nan_to_num(preds, nan=1.0 / len(settings.CLASS_NAMES), posinf=1.0, neginf=0.0)

                # Check if softmax is needed (avoid double-softmax if model outputs probabilities)
                row_sums = np.sum(preds, axis=1, keepdims=True)
                if not np.all(np.isclose(row_sums, 1.0, atol=1e-2)):
                    exp_preds = np.exp(preds - np.max(preds, axis=1, keepdims=True))
                    preds = exp_preds / np.sum(exp_preds, axis=1, keepdims=True)
                else:
                    row_sums[row_sums == 0] = 1.0
                    preds = preds / row_sums

                return preds

            logger.info(f"Generating LIME explanation ({num_samples} samples, {num_features} features, class {target_class_idx})")
            explainer = lime_image.LimeImageExplainer(random_state=42)

            explanation = explainer.explain_instance(
                original_img,
                predict_fn,
                labels=(target_class_idx,),
                top_labels=None,
                num_samples=num_samples,
                random_seed=42
            )

            # 1. Positive-only superpixels (evidence supporting target class)
            temp_pos, mask_pos = explanation.get_image_and_mask(
                target_class_idx,
                positive_only=True,
                num_features=num_features,
                hide_rest=False
            )

            # 2. Positive & negative superpixels
            temp_all, mask_all = explanation.get_image_and_mask(
                target_class_idx,
                positive_only=False,
                num_features=num_features,
                hide_rest=False
            )

            # Draw superpixel boundaries (yellow-green for positive evidence)
            norm_orig = original_img.astype(np.float32) / 255.0
            img_with_pos_boundaries = mark_boundaries(norm_orig, mask_pos, color=(0.2, 0.9, 0.2)) # bright green
            img_with_pos_boundaries = (np.clip(img_with_pos_boundaries, 0.0, 1.0) * 255).astype(np.uint8)

            # Highlight positive (green) and negative (red) superpixels
            pos_neg_overlay = original_img.copy()
            segments = explanation.segments
            local_exp_dict = dict(explanation.local_exp.get(target_class_idx, []))

            for seg_id, weight in local_exp_dict.items():
                seg_mask = (segments == seg_id)
                if weight > 0:
                    # Positive contribution: tint green
                    pos_neg_overlay[seg_mask] = (
                        0.6 * pos_neg_overlay[seg_mask] + 0.4 * np.array([0, 220, 0])
                    ).astype(np.uint8)
                elif weight < 0:
                    # Negative contribution: tint red
                    pos_neg_overlay[seg_mask] = (
                        0.6 * pos_neg_overlay[seg_mask] + 0.4 * np.array([220, 0, 0])
                    ).astype(np.uint8)

            # Continuous superpixel saliency mask for consistency analysis
            saliency_mask = mask_pos.astype(np.float32)

            # Retrieve top local feature weights from explanation
            top_weights = []
            if target_class_idx in explanation.local_exp:
                for seg_id, weight in explanation.local_exp[target_class_idx][:num_features]:
                    top_weights.append({
                        "segment_id": int(seg_id),
                        "weight": float(weight),
                        "contribution": "positive" if weight > 0 else "negative"
                    })

            meta = {
                "explainer": "LimeImageExplainer",
                "segmentation_algorithm": "quickshift / slic",
                "num_samples": num_samples,
                "num_features": num_features,
                "target_class_idx": target_class_idx,
                "superpixel_count": int(np.max(explanation.segments) + 1),
                "top_features": top_weights,
                "pos_neg_overlay": pos_neg_overlay
            }

            logger.info("LIME explanation computed successfully")
            return saliency_mask, img_with_pos_boundaries, original_img, meta

        except Exception as e:
            logger.error(f"Error generating LIME explanation: {str(e)}", exc_info=True)
            return None

    def save_lime_visualization(
        self,
        output_path: str,
        original_img: np.ndarray,
        img_with_boundaries: np.ndarray,
        saliency_mask: np.ndarray,
        target_class_name: str,
        pos_neg_overlay: Optional[np.ndarray] = None
    ) -> bool:
        """Saves a multi-panel LIME superpixel explanation figure."""
        try:
            fig, axes = plt.subplots(1, 4, figsize=(18, 4.5), dpi=150)

            # Panel 1: Original MRI
            axes[0].imshow(original_img)
            axes[0].set_title("Original MRI", fontsize=11, fontweight="bold")
            axes[0].axis("off")

            # Panel 2: Superpixel Segmentation with Positive Boundaries
            axes[1].imshow(img_with_boundaries)
            axes[1].set_title(f"Positive Superpixels ({target_class_name.capitalize()})", fontsize=11, fontweight="bold")
            axes[1].axis("off")

            # Panel 3: Positive vs Negative Contributions
            if pos_neg_overlay is not None:
                axes[2].imshow(pos_neg_overlay)
                axes[2].set_title("Evidence (Green: For, Red: Against)", fontsize=11, fontweight="bold")
            else:
                axes[2].imshow(img_with_boundaries)
                axes[2].set_title("Attribution Boundaries", fontsize=11, fontweight="bold")
            axes[2].axis("off")

            # Panel 4: Heatmap of Influential Regions
            heatmap_colored = cv2.applyColorMap(np.uint8(255 * saliency_mask), cv2.COLORMAP_TURBO)
            heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)
            blend = cv2.addWeighted(original_img, 0.5, heatmap_colored, 0.5, 0)
            axes[3].imshow(blend)
            axes[3].set_title("Salient Superpixel Overlay", fontsize=11, fontweight="bold")
            axes[3].axis("off")

            plt.tight_layout()
            plt.savefig(output_path, bbox_inches="tight")
            plt.close(fig)

            # Validate the saved file exists, non-empty, and is readable
            if not os.path.exists(output_path) or os.path.getsize(output_path) == 0:
                logger.error(f"LIME visualization file is empty or missing: {output_path}")
                return False

            # Verify image is decodable
            test_img = Image.open(output_path)
            test_img.verify()
            logger.info(f"LIME visualization saved and validated: {output_path}")
            return True
        except Exception as e:
            logger.error(f"Failed to save LIME figure: {str(e)}", exc_info=True)
            return False


shap_service = SHAPService()
lime_service = LIMEService()
