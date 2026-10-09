import numpy as np
import tensorflow as tf
import cv2
from typing import Optional, Tuple
import logging
from .model_loader import model_service
from .preprocessing import preprocessor
from PIL import Image

logger = logging.getLogger(__name__)

class GradCAMService:
    """Implements Grad-CAM visualization."""

    def generate_gradcam(self, image_path: str, target_class_idx: int, layer_name: Optional[str] = None) -> Optional[np.ndarray]:
        """
        Generate Grad-CAM heatmap for the given image and target class.
        Returns normalized heatmap array.
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready")
                return None

            model = model_service.model

            # Use target layer from metadata if not specified
            if layer_name is None:
                layer_name = model_service.metadata.get("target_layer_name", "block5_conv3")

            logger.info(f"Generating Grad-CAM using layer: {layer_name}")

            # Load and preprocess image
            img_array = preprocessor.preprocess_for_prediction(image_path)
            if img_array is None:
                return None

            # Create gradient model
            grad_model = tf.keras.models.Model(
                inputs=[model.input],
                outputs=[model.get_layer(layer_name).output, model.output]
            )

            # Compute gradients
            with tf.GradientTape() as tape:
                conv_outputs, predictions = grad_model(img_array)
                loss = predictions[:, target_class_idx]

            # Get gradients of the loss with respect to the conv layer output
            grads = tape.gradient(loss, conv_outputs)

            # Global average pooling of gradients
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

            # Weight the conv output by the gradients
            conv_outputs = conv_outputs[0]
            pooled_grads = pooled_grads.numpy()
            conv_outputs = conv_outputs.numpy()

            for i in range(len(pooled_grads)):
                conv_outputs[:, :, i] *= pooled_grads[i]

            # Create heatmap
            heatmap = np.mean(conv_outputs, axis=-1)

            # Normalize heatmap
            heatmap = np.maximum(heatmap, 0)  # ReLU
            if np.max(heatmap) > 0:
                heatmap = heatmap / np.max(heatmap)

            logger.info("Grad-CAM generated successfully")
            return heatmap

        except Exception as e:
            logger.error(f"Error generating Grad-CAM: {str(e)}")
            return None

    def generate_gradcam_plusplus(self, image_path: str, target_class_idx: int, layer_name: Optional[str] = None) -> Optional[np.ndarray]:
        """
        Generate Grad-CAM++ heatmap (improved version with better localization).
        Returns normalized heatmap array.
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready")
                return None

            model = model_service.model

            if layer_name is None:
                layer_name = model_service.metadata.get("target_layer_name", "block5_conv3")

            logger.info(f"Generating Grad-CAM++ using layer: {layer_name}")

            # Load and preprocess image
            img_array = preprocessor.preprocess_for_prediction(image_path)
            if img_array is None:
                return None

            # Create gradient model
            grad_model = tf.keras.models.Model(
                inputs=[model.input],
                outputs=[model.get_layer(layer_name).output, model.output]
            )

            # Compute gradients with second and third order
            with tf.GradientTape() as tape1:
                with tf.GradientTape() as tape2:
                    with tf.GradientTape() as tape3:
                        conv_outputs, predictions = grad_model(img_array)
                        loss = predictions[:, target_class_idx]

                    # First order gradients
                    grads = tape3.gradient(loss, conv_outputs)

                # Second order gradients
                grads_2 = tape2.gradient(grads, conv_outputs)

            # Third order gradients
            grads_3 = tape1.gradient(grads_2, conv_outputs)

            # Calculate weights (alpha)
            grads = grads[0]
            grads_2 = grads_2[0] if grads_2 is not None else tf.zeros_like(grads)
            grads_3 = grads_3[0] if grads_3 is not None else tf.zeros_like(grads)

            # Compute alpha weights
            denominator = 2.0 * grads_2 + tf.reduce_sum(grads_3 * conv_outputs[0], axis=(0, 1), keepdims=True) + 1e-7
            alpha = grads_2 / denominator

            # ReLU on gradients
            relu_grads = tf.maximum(grads, 0.0)

            # Weight gradients by alpha
            weights = tf.reduce_sum(alpha * relu_grads, axis=(0, 1))

            # Generate weighted combination
            conv_outputs = conv_outputs[0].numpy()
            weights = weights.numpy()

            heatmap = np.zeros(conv_outputs.shape[:2], dtype=np.float32)
            for i, w in enumerate(weights):
                heatmap += w * conv_outputs[:, :, i]

            # Normalize
            heatmap = np.maximum(heatmap, 0)
            if np.max(heatmap) > 0:
                heatmap = heatmap / np.max(heatmap)

            logger.info("Grad-CAM++ generated successfully")
            return heatmap

        except Exception as e:
            logger.error(f"Error generating Grad-CAM++: {str(e)}")
            # Fallback to regular Grad-CAM
            logger.warning("Falling back to regular Grad-CAM")
            return self.generate_gradcam(image_path, target_class_idx, layer_name)

    def overlay_heatmap_on_image(self, image_path: str, heatmap: np.ndarray, alpha: float = 0.4) -> Optional[np.ndarray]:
        """
        Overlay heatmap on original image.
        Returns RGB image array.
        """
        try:
            # Load original image
            original_img = preprocessor.load_image_for_visualization(image_path)
            if original_img is None:
                return None

            # Resize heatmap to match image size
            heatmap_resized = cv2.resize(heatmap, (original_img.shape[1], original_img.shape[0]))

            # Convert heatmap to RGB
            heatmap_colored = cv2.applyColorMap(np.uint8(255 * heatmap_resized), cv2.COLORMAP_JET)
            heatmap_colored = cv2.cvtColor(heatmap_colored, cv2.COLOR_BGR2RGB)

            # Overlay
            overlay = cv2.addWeighted(original_img, 1-alpha, heatmap_colored, alpha, 0)

            return overlay

        except Exception as e:
            logger.error(f"Error overlaying heatmap: {str(e)}")
            return None

gradcam_service = GradCAMService()
