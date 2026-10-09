import numpy as np
import shap
from lime import lime_image
from skimage.segmentation import mark_boundaries
import logging
from typing import Optional, Tuple
from .model_loader import model_service
from .preprocessing import preprocessor
import tensorflow as tf

logger = logging.getLogger(__name__)

class SHAPService:
    """Implements SHAP explanations for image classification."""

    def generate_shap_explanation(self, image_path: str, target_class_idx: int, num_samples: int = 50) -> Optional[Tuple[np.ndarray, np.ndarray]]:
        """
        Generate SHAP explanation for the given image.
        Returns (shap_values, original_image).
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready")
                return None

            logger.info(f"Generating SHAP explanation with {num_samples} samples")

            # Load original image for visualization
            original_img = preprocessor.load_image_for_visualization(image_path)
            if original_img is None:
                return None

            # Preprocess for model
            img_preprocessed = preprocessor.preprocess_for_prediction(image_path)
            if img_preprocessed is None:
                return None

            model = model_service.model

            # Create prediction function
            def predict_fn(images):
                """Prediction function for SHAP."""
                predictions = model.predict(images, verbose=0)
                return predictions

            # Use GradientExplainer for deep learning models
            # Use a small background dataset (the image itself)
            background = img_preprocessed[:1]  # Single image as background

            explainer = shap.GradientExplainer(model, background)

            # Calculate SHAP values
            shap_values = explainer.shap_values(img_preprocessed, nsamples=num_samples)

            # Get SHAP values for target class
            if isinstance(shap_values, list):
                shap_vals = shap_values[target_class_idx][0]
            else:
                shap_vals = shap_values[0, :, :, :, target_class_idx]

            # Aggregate across channels if needed
            if len(shap_vals.shape) == 3:
                shap_vals = np.mean(np.abs(shap_vals), axis=-1)

            # Normalize
            if np.max(np.abs(shap_vals)) > 0:
                shap_vals = shap_vals / np.max(np.abs(shap_vals))

            logger.info("SHAP explanation generated successfully")
            return shap_vals, original_img

        except Exception as e:
            logger.error(f"Error generating SHAP explanation: {str(e)}")
            logger.info("SHAP can be computationally intensive. Consider using a simpler explainer or fewer samples.")
            return None

class LIMEService:
    """Implements LIME explanations for image classification."""

    def generate_lime_explanation(self, image_path: str, target_class_idx: int, num_samples: int = 100, num_features: int = 10) -> Optional[Tuple[np.ndarray, np.ndarray]]:
        """
        Generate LIME explanation for the given image.
        Returns (lime_mask, original_image_with_boundaries).
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready")
                return None

            logger.info(f"Generating LIME explanation with {num_samples} samples")

            # Load original image
            original_img = preprocessor.load_image_for_visualization(image_path)
            if original_img is None:
                return None

            model = model_service.model

            # Create prediction function for LIME
            def predict_fn(images):
                """Prediction function that handles LIME's image format."""
                # LIME passes images in [0, 255] range
                # Normalize to [0, 1] for model
                images_normalized = images.astype(np.float32) / 255.0
                predictions = model.predict(images_normalized, verbose=0)
                return predictions

            # Create LIME explainer
            explainer = lime_image.LimeImageExplainer()

            # Generate explanation
            explanation = explainer.explain_instance(
                original_img,
                predict_fn,
                top_labels=1,
                hide_color=0,
                num_samples=num_samples,
                random_seed=42
            )

            # Get mask for target class
            temp, mask = explanation.get_image_and_mask(
                target_class_idx,
                positive_only=True,
                num_features=num_features,
                hide_rest=False
            )

            # Create visualization with boundaries
            img_with_boundaries = mark_boundaries(original_img / 255.0, mask)
            img_with_boundaries = (img_with_boundaries * 255).astype(np.uint8)

            logger.info("LIME explanation generated successfully")
            return mask.astype(np.float32), img_with_boundaries

        except Exception as e:
            logger.error(f"Error generating LIME explanation: {str(e)}")
            return None

shap_service = SHAPService()
lime_service = LIMEService()
