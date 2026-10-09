import numpy as np
import cv2
from typing import Dict, Optional, Tuple
import logging
from .model_loader import model_service
from .preprocessing import preprocessor
from .gradcam import gradcam_service
import tensorflow as tf
from skimage.metrics import structural_similarity as ssim

logger = logging.getLogger(__name__)

class ReliabilityAnalyzer:
    """Analyzes reliability and robustness of XAI explanations."""

    def compute_faithfulness(self, image_path: str, heatmap: np.ndarray, target_class_idx: int, num_steps: int = 10) -> Optional[Dict]:
        """
        Compute faithfulness by measuring how prediction changes when important regions are masked.
        Returns faithfulness metrics.
        """
        try:
            if not model_service.is_ready:
                return None

            logger.info("Computing faithfulness metric")

            model = model_service.model

            # Get original prediction
            img_array = preprocessor.preprocess_for_prediction(image_path)
            if img_array is None:
                return None

            original_pred = model.predict(img_array, verbose=0)[0]
            original_confidence = float(original_pred[target_class_idx])

            # Load visualization image
            img_vis = preprocessor.load_image_for_visualization(image_path)
            if img_vis is None:
                return None

            # Resize heatmap to image size
            heatmap_resized = cv2.resize(heatmap, (img_vis.shape[1], img_vis.shape[0]))

            # Sort pixels by importance
            flat_heatmap = heatmap_resized.flatten()
            importance_order = np.argsort(flat_heatmap)[::-1]  # Descending order

            confidences = [original_confidence]
            percentages = [0]

            # Progressively mask important regions
            masked_img = img_vis.copy()
            total_pixels = len(importance_order)

            for step in range(1, num_steps + 1):
                # Calculate how many pixels to mask
                mask_fraction = step / num_steps
                num_pixels_to_mask = int(total_pixels * mask_fraction)

                # Mask top important pixels
                pixels_to_mask = importance_order[:num_pixels_to_mask]

                # Convert flat indices to 2D coordinates
                mask_y = pixels_to_mask // img_vis.shape[1]
                mask_x = pixels_to_mask % img_vis.shape[1]

                # Create masked image (set to gray)
                masked_img = img_vis.copy()
                masked_img[mask_y, mask_x] = 128

                # Preprocess masked image
                masked_pil = tf.keras.preprocessing.image.array_to_img(masked_img)
                masked_pil = masked_pil.resize((preprocessor.input_size[0], preprocessor.input_size[1]))
                masked_array = tf.keras.preprocessing.image.img_to_array(masked_pil)
                masked_array = masked_array.astype(np.float32) / 255.0
                masked_array = np.expand_dims(masked_array, axis=0)

                # Get prediction
                masked_pred = model.predict(masked_array, verbose=0)[0]
                masked_confidence = float(masked_pred[target_class_idx])

                confidences.append(masked_confidence)
                percentages.append(mask_fraction * 100)

            # Calculate faithfulness score (area under curve)
            faithfulness_score = np.trapz(confidences, dx=1.0/num_steps)
            confidence_drop = original_confidence - confidences[-1]

            result = {
                "faithfulness_score": float(faithfulness_score),
                "original_confidence": original_confidence,
                "final_confidence": confidences[-1],
                "confidence_drop": float(confidence_drop),
                "deletion_curve": {
                    "percentages": percentages,
                    "confidences": confidences
                },
                "interpretation": "Higher confidence drop indicates more faithful explanation"
            }

            logger.info(f"Faithfulness computed: score={faithfulness_score:.4f}")
            return result

        except Exception as e:
            logger.error(f"Error computing faithfulness: {str(e)}")
            return None

    def compute_stability(self, image_path: str, target_class_idx: int, perturbation_strength: float = 0.1, num_perturbations: int = 5) -> Optional[Dict]:
        """
        Compute stability by comparing explanations under small input perturbations.
        Returns stability metrics.
        """
        try:
            if not model_service.is_ready:
                return None

            logger.info("Computing stability metric")

            # Generate original Grad-CAM
            original_heatmap = gradcam_service.generate_gradcam(image_path, target_class_idx)
            if original_heatmap is None:
                return None

            # Load original image
            img_vis = preprocessor.load_image_for_visualization(image_path)
            if img_vis is None:
                return None

            similarities = []

            # Generate perturbed images and their explanations
            for i in range(num_perturbations):
                # Add small noise
                noise = np.random.normal(0, perturbation_strength * 255, img_vis.shape)
                perturbed_img = np.clip(img_vis.astype(np.float32) + noise, 0, 255).astype(np.uint8)

                # Save temporarily
                temp_path = image_path.replace('.jpg', f'_temp_pert_{i}.jpg').replace('.jpeg', f'_temp_pert_{i}.jpg').replace('.png', f'_temp_pert_{i}.png')
                cv2.imwrite(temp_path, cv2.cvtColor(perturbed_img, cv2.COLOR_RGB2BGR))

                # Generate Grad-CAM for perturbed image
                perturbed_heatmap = gradcam_service.generate_gradcam(temp_path, target_class_idx)

                # Clean up temp file
                import os
                if os.path.exists(temp_path):
                    os.remove(temp_path)

                if perturbed_heatmap is not None:
                    # Compute similarity (SSIM)
                    similarity = ssim(original_heatmap, perturbed_heatmap, data_range=1.0)
                    similarities.append(float(similarity))

            if not similarities:
                return None

            avg_similarity = np.mean(similarities)
            std_similarity = np.std(similarities)

            result = {
                "average_similarity": float(avg_similarity),
                "std_similarity": float(std_similarity),
                "min_similarity": float(np.min(similarities)),
                "max_similarity": float(np.max(similarities)),
                "num_perturbations": num_perturbations,
                "perturbation_strength": perturbation_strength,
                "interpretation": "Higher similarity indicates more stable explanation"
            }

            logger.info(f"Stability computed: avg_similarity={avg_similarity:.4f}")
            return result

        except Exception as e:
            logger.error(f"Error computing stability: {str(e)}")
            return None

    def compute_consistency(self, image_path: str, target_class_idx: int, heatmaps: Dict[str, np.ndarray]) -> Optional[Dict]:
        """
        Compute consistency between different explanation methods.
        Returns consistency metrics between method pairs.
        """
        try:
            logger.info("Computing consistency between explanation methods")

            if len(heatmaps) < 2:
                logger.warning("Need at least 2 heatmaps for consistency analysis")
                return None

            method_names = list(heatmaps.keys())
            comparisons = []

            # Compare each pair of methods
            for i in range(len(method_names)):
                for j in range(i + 1, len(method_names)):
                    method1 = method_names[i]
                    method2 = method_names[j]

                    heatmap1 = heatmaps[method1]
                    heatmap2 = heatmaps[method2]

                    # Ensure same size
                    if heatmap1.shape != heatmap2.shape:
                        heatmap2 = cv2.resize(heatmap2, (heatmap1.shape[1], heatmap1.shape[0]))

                    # Compute correlation
                    correlation = np.corrcoef(heatmap1.flatten(), heatmap2.flatten())[0, 1]

                    # Compute SSIM
                    similarity = ssim(heatmap1, heatmap2, data_range=1.0)

                    comparisons.append({
                        "method1": method1,
                        "method2": method2,
                        "correlation": float(correlation),
                        "ssim": float(similarity)
                    })

            # Calculate average consistency
            avg_correlation = np.mean([c["correlation"] for c in comparisons])
            avg_ssim = np.mean([c["ssim"] for c in comparisons])

            result = {
                "average_correlation": float(avg_correlation),
                "average_ssim": float(avg_ssim),
                "comparisons": comparisons,
                "interpretation": "Higher values indicate more consistent explanations across methods"
            }

            logger.info(f"Consistency computed: avg_correlation={avg_correlation:.4f}")
            return result

        except Exception as e:
            logger.error(f"Error computing consistency: {str(e)}")
            return None

reliability_analyzer = ReliabilityAnalyzer()
