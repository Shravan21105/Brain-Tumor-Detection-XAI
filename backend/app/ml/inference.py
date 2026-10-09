import numpy as np
from typing import Dict, Optional, Tuple
import logging
from .model_loader import model_service
from .preprocessing import preprocessor
from ..core.config import settings
import tensorflow as tf

logger = logging.getLogger(__name__)

class InferenceService:
    """Handles model inference and prediction."""

    def predict(self, image_path: str) -> Optional[Dict]:
        """
        Run inference on the uploaded image.
        Returns prediction results with class probabilities.
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready for inference")
                return None

            # Preprocess image
            preprocessed_image = preprocessor.preprocess_for_prediction(image_path)
            if preprocessed_image is None:
                logger.error("Failed to preprocess image")
                return None

            # Run inference
            model = model_service.model
            predictions = model.predict(preprocessed_image, verbose=0)

            # Handle model output (check if softmax already applied)
            # Most trained models have softmax in final layer
            probabilities = predictions[0]

            # Ensure probabilities sum to ~1.0
            prob_sum = np.sum(probabilities)
            if prob_sum < 0.99 or prob_sum > 1.01:
                # Apply softmax if needed
                probabilities = tf.nn.softmax(probabilities).numpy()

            # Get predicted class
            predicted_idx = int(np.argmax(probabilities))
            predicted_class = settings.CLASS_NAMES[predicted_idx]
            confidence = float(probabilities[predicted_idx])

            # Create class probabilities dictionary
            class_probabilities = {
                class_name: float(probabilities[idx])
                for idx, class_name in enumerate(settings.CLASS_NAMES)
            }

            result = {
                "predicted_class": predicted_class,
                "predicted_index": predicted_idx,
                "confidence": confidence,
                "probabilities": class_probabilities,
                "model_name": "VGG16",
                "framework": "TensorFlow/Keras"
            }

            logger.info(f"Prediction completed: {predicted_class} ({confidence:.4f})")
            return result

        except Exception as e:
            logger.error(f"Error during inference: {str(e)}")
            return None

    def get_model_output_for_gradcam(self, image_path: str, target_class_idx: Optional[int] = None) -> Tuple[Optional[np.ndarray], Optional[int]]:
        """
        Get model output for Grad-CAM computation.
        Returns (preprocessed_image, target_class_index).
        """
        try:
            preprocessed_image = preprocessor.preprocess_for_prediction(image_path)
            if preprocessed_image is None:
                return None, None

            if target_class_idx is None:
                # Use predicted class
                result = self.predict(image_path)
                if result:
                    target_class_idx = result["predicted_index"]
                else:
                    return None, None

            return preprocessed_image, target_class_idx

        except Exception as e:
            logger.error(f"Error preparing image for Grad-CAM: {str(e)}")
            return None, None

inference_service = InferenceService()
