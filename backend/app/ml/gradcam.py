import numpy as np
import tensorflow as tf
import cv2
from typing import Optional, Tuple, Dict, Any
import logging
from .model_loader import model_service
from .preprocessing import preprocessor

logger = logging.getLogger(__name__)

class GradCAMService:
    """Implements authentic Grad-CAM and Grad-CAM++ visualizations for VGG16."""

    def _get_feature_and_classifier(self, layer_name: Optional[str] = None):
        """Constructs submodels for feature map extraction and downstream logit evaluation."""
        if not model_service.is_ready:
            raise RuntimeError("Model service not ready")

        model = model_service.model
        if layer_name is None:
            layer_name = model_service.metadata.get("target_layer_name", "block5_conv3")

        # Check if model has nested functional submodel (such as vgg16)
        vgg_layer = None
        for layer in model.layers:
            if hasattr(layer, "get_layer"):
                vgg_layer = layer
                break

        if vgg_layer is not None:
            target_layer = vgg_layer.get_layer(layer_name)
            # Create feature extractor from vgg_layer
            feature_extractor = tf.keras.Model(
                inputs=vgg_layer.inputs,
                outputs=[target_layer.output, vgg_layer.output]
            )
            # Downstream classifier function computing pre-softmax logits
            def forward_logits(features):
                x = features
                for l in model.layers[1:-1]:
                    x = l(x)
                last_layer = model.layers[-1]
                if hasattr(last_layer, "kernel") and hasattr(last_layer, "bias"):
                    return tf.matmul(x, last_layer.kernel) + last_layer.bias
                return last_layer(x)

            return feature_extractor, forward_logits, layer_name
        else:
            target_layer = model.get_layer(layer_name)
            feature_extractor = tf.keras.Model(
                inputs=model.inputs,
                outputs=[target_layer.output, model.output]
            )
            def forward_logits(features):
                return features
            return feature_extractor, forward_logits, layer_name

    def generate_gradcam(
        self, 
        image_path: str, 
        target_class_idx: int, 
        layer_name: Optional[str] = None,
        return_metadata: bool = False
    ) -> Any:
        """
        Generate standard Grad-CAM heatmap using first-order gradient of pre-softmax logits.
        Returns normalized 2D heatmap in [0, 1] range (and optional diagnostics metadata).
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready for Grad-CAM")
                return (None, {}) if return_metadata else None

            img_array = preprocessor.preprocess_for_prediction(image_path)
            if img_array is None:
                return (None, {}) if return_metadata else None

            feature_extractor, forward_logits, used_layer = self._get_feature_and_classifier(layer_name)
            logger.info(f"Computing Grad-CAM with target layer: {used_layer} for class: {target_class_idx}")

            with tf.GradientTape() as tape:
                conv_outputs, downstream_features = feature_extractor(img_array)
                logits = forward_logits(downstream_features)
                target_score = logits[:, target_class_idx]

            grads = tape.gradient(target_score, conv_outputs)
            if grads is None:
                logger.error("Gradients could not be computed for Grad-CAM")
                return (None, {}) if return_metadata else None

            # Global average pooling of gradients: (batch, H, W, channels) -> (channels,)
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

            # Linear combination of feature maps weighted by pooled gradients
            cam = tf.reduce_sum(tf.multiply(pooled_grads, conv_outputs[0]), axis=-1)

            # Non-negative ReLU to isolate positively contributing features
            cam = tf.maximum(cam, 0.0)

            # Check finite values
            cam_np = cam.numpy()
            if not np.all(np.isfinite(cam_np)):
                logger.error("Grad-CAM produced non-finite values")
                return (None, {}) if return_metadata else None

            max_val = float(np.max(cam_np))
            min_val = float(np.min(cam_np))
            metadata = {
                "target_layer": used_layer,
                "activation_shape": list(conv_outputs.shape),
                "gradient_shape": list(grads.shape),
                "raw_min": min_val,
                "raw_max": max_val,
                "raw_mean": float(np.mean(cam_np)),
                "raw_std": float(np.std(cam_np)),
                "is_constant": bool(max_val <= 1e-12 or (max_val - min_val) < 1e-12),
                "max_coord": [int(c) for c in np.unravel_index(np.argmax(cam_np), cam_np.shape)]
            }

            if max_val > 1e-12:
                cam_normalized = cam_np / max_val
            else:
                logger.warning("Grad-CAM map is constant or all-zero")
                cam_normalized = np.zeros_like(cam_np)

            if return_metadata:
                return cam_normalized, metadata
            return cam_normalized

        except Exception as e:
            logger.error(f"Error generating Grad-CAM: {str(e)}", exc_info=True)
            return (None, {}) if return_metadata else None

    def generate_gradcam_plusplus(
        self, 
        image_path: str, 
        target_class_idx: int, 
        layer_name: Optional[str] = None,
        return_metadata: bool = False
    ) -> Any:
        """
        Generate authentic Grad-CAM++ heatmap using Chattopadhay et al. (2018) Eq. 19
        formulation with analytical exponential reduction on pre-softmax logits.
        Returns normalized 2D heatmap in [0, 1] range (and optional diagnostics metadata).
        """
        try:
            if not model_service.is_ready:
                logger.error("Model not ready for Grad-CAM++")
                return (None, {}) if return_metadata else None

            img_array = preprocessor.preprocess_for_prediction(image_path)
            if img_array is None:
                return (None, {}) if return_metadata else None

            feature_extractor, forward_logits, used_layer = self._get_feature_and_classifier(layer_name)
            logger.info(f"Computing Grad-CAM++ with target layer: {used_layer} for class: {target_class_idx}")

            with tf.GradientTape() as tape:
                conv_outputs, downstream_features = feature_extractor(img_array)
                logits = forward_logits(downstream_features)
                target_score = logits[:, target_class_idx]

            grads = tape.gradient(target_score, conv_outputs)
            if grads is None:
                logger.error("Gradients could not be computed for Grad-CAM++")
                return (None, {}) if return_metadata else None

            # Grad-CAM++ weighting (Chattopadhay et al. 2018, Eq. 19):
            # alpha_{i,j,k}^c = (grads_{i,j,k})^2 / [2*(grads_{i,j,k})^2 + sum_{a,b}(conv_{a,b,k} * (grads_{a,b,k})^3) + eps]
            g2 = tf.square(grads)
            g3 = g2 * grads

            # Spatial sum of conv_outputs * g3: shape (1, 1, 1, channels)
            sum_g3_conv = tf.reduce_sum(conv_outputs * g3, axis=(1, 2), keepdims=True)
            denominator = 2.0 * g2 + sum_g3_conv

            # Numerically safe alpha calculation
            safe_denominator = tf.where(tf.abs(denominator) > 1e-10, denominator, tf.ones_like(denominator))
            alpha = tf.where(tf.abs(denominator) > 1e-10, g2 / safe_denominator, 0.0)

            # Weight positive gradients by alpha
            relu_grads = tf.maximum(grads, 0.0)
            alpha_relu = alpha * relu_grads
            weights = tf.reduce_sum(alpha_relu, axis=(1, 2))[0]  # Shape: (channels,)

            # Weighted linear combination of feature maps
            cam_pp = tf.reduce_sum(tf.multiply(weights, conv_outputs[0]), axis=-1)

            # Non-negative ReLU
            cam_pp = tf.maximum(cam_pp, 0.0)

            cam_np = cam_pp.numpy()
            if not np.all(np.isfinite(cam_np)):
                logger.error("Grad-CAM++ produced non-finite values")
                return (None, {}) if return_metadata else None

            max_val = float(np.max(cam_np))
            min_val = float(np.min(cam_np))
            metadata = {
                "target_layer": used_layer,
                "activation_shape": list(conv_outputs.shape),
                "gradient_shape": list(grads.shape),
                "raw_min": min_val,
                "raw_max": max_val,
                "raw_mean": float(np.mean(cam_np)),
                "raw_std": float(np.std(cam_np)),
                "is_constant": bool(max_val <= 1e-12 or (max_val - min_val) < 1e-12),
                "max_coord": [int(c) for c in np.unravel_index(np.argmax(cam_np), cam_np.shape)]
            }

            if max_val > 1e-12:
                cam_normalized = cam_np / max_val
            else:
                logger.warning("Grad-CAM++ map is constant or all-zero")
                cam_normalized = np.zeros_like(cam_np)

            if return_metadata:
                return cam_normalized, metadata
            return cam_normalized

        except Exception as e:
            logger.error(f"Error generating Grad-CAM++: {str(e)}", exc_info=True)
            return (None, {}) if return_metadata else None

    def generate_colored_heatmap(
        self, 
        heatmap: np.ndarray, 
        target_size: Optional[Tuple[int, int]] = None
    ) -> Optional[np.ndarray]:
        """
        Convert normalized 2D attribution map into colored scientific colormap (JET).
        Resizes to target_size (width, height) using cubic interpolation.
        Returns BGR 3-channel uint8 image (ready for cv2.imwrite or cv2.addWeighted).
        Colormap transitions: Deep Blue (0) -> Cyan -> Yellow -> Red (255).
        """
        try:
            if heatmap is None:
                return None

            h_map = np.clip(heatmap, 0.0, 1.0)
            if target_size is not None:
                target_w, target_h = target_size
                h_map = cv2.resize(h_map, (target_w, target_h), interpolation=cv2.INTER_CUBIC)
                h_map = np.clip(h_map, 0.0, 1.0)

            colored_bgr = cv2.applyColorMap(np.uint8(255 * h_map), cv2.COLORMAP_JET)
            return colored_bgr
        except Exception as e:
            logger.error(f"Error generating colored heatmap: {str(e)}")
            return None

    def overlay_heatmap_on_image(
        self, 
        image_path: str, 
        heatmap: np.ndarray, 
        alpha: float = 0.45
    ) -> Optional[np.ndarray]:
        """
        Overlay colored heatmap directly onto the original MRI image.
        Maintains original MRI spatial dimensions and coordinates.
        Returns RGB image array (H, W, 3) for visualization / Pillow / display.
        """
        try:
            orig_bgr = cv2.imread(image_path)
            if orig_bgr is None:
                orig_rgb = preprocessor.load_image_for_visualization(image_path)
                if orig_rgb is None:
                    return None
                orig_bgr = cv2.cvtColor(orig_rgb, cv2.COLOR_RGB2BGR)

            orig_h, orig_w = orig_bgr.shape[:2]
            colored_bgr = self.generate_colored_heatmap(heatmap, target_size=(orig_w, orig_h))
            if colored_bgr is None:
                return None

            overlay_bgr = cv2.addWeighted(orig_bgr, 1.0 - alpha, colored_bgr, alpha, 0)
            overlay_rgb = cv2.cvtColor(overlay_bgr, cv2.COLOR_BGR2RGB)
            return overlay_rgb

        except Exception as e:
            logger.error(f"Error overlaying heatmap: {str(e)}")
            return None

gradcam_service = GradCAMService()

