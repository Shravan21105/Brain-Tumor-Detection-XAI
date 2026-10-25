import numpy as np
from PIL import Image
import cv2
from typing import Tuple, Optional
import logging
from ..core.config import settings

logger = logging.getLogger(__name__)

class ImagePreprocessor:
    """Handles image preprocessing to match training pipeline."""

    def __init__(self):
        self.input_size = (settings.MODEL_INPUT_SIZE, settings.MODEL_INPUT_SIZE)
        self.channels = settings.MODEL_INPUT_CHANNELS

    def preprocess_array_for_prediction(self, images: np.ndarray) -> np.ndarray:
        """
        Preprocess image numpy array or batch of arrays for VGG16 model inference.
        Accepts:
            - Single image (H, W, 3) or (H, W)
            - Batch of images (N, H, W, 3)
        Ensures:
            - 4D batch float32 array: (N, 224, 224, 3)
            - Resized to (224, 224) if dimensions differ
            - Pixel values in float32
            - VGG16 ImageNet preprocessing applied (RGB to BGR, zero-center with ImageNet mean)
        """
        from tensorflow.keras.applications.vgg16 import preprocess_input

        imgs = np.asarray(images, dtype=np.float32)

        # Handle 2D grayscale (H, W) -> (H, W, 3)
        if imgs.ndim == 2:
            imgs = np.stack([imgs] * 3, axis=-1)

        # Handle single 3D image (H, W, 3) -> (1, H, W, 3)
        if imgs.ndim == 3:
            imgs = np.expand_dims(imgs, axis=0)

        # Validate channel count
        if imgs.shape[-1] != self.channels:
            if imgs.shape[-1] == 1:
                imgs = np.repeat(imgs, 3, axis=-1)
            elif imgs.shape[-1] == 4:
                imgs = imgs[:, :, :, :3]
            else:
                raise ValueError(f"Expected 3 channels, got {imgs.shape[-1]}")

        # If pixel values are in [0, 1], scale to [0, 255]
        if np.max(imgs) <= 1.0 and np.min(imgs) >= 0.0 and np.max(imgs) > 0.0:
            imgs = imgs * 255.0

        # Resize if spatial dimensions differ from model input size
        target_h, target_w = self.input_size
        batch_size, h, w, c = imgs.shape
        if (h, w) != (target_h, target_w):
            resized_batch = np.zeros((batch_size, target_h, target_w, c), dtype=np.float32)
            for i in range(batch_size):
                resized_batch[i] = cv2.resize(imgs[i], (target_w, target_h), interpolation=cv2.INTER_LANCZOS4)
            imgs = resized_batch

        # Apply standard VGG16 ImageNet preprocessing (in-place safe copy)
        processed_batch = preprocess_input(imgs.copy())
        return processed_batch

    def preprocess_for_prediction(self, image_path: str) -> Optional[np.ndarray]:
        """
        Preprocess image from file path for VGG16 prediction.
        Returns preprocessed array ready for model inference with shape (1, 224, 224, 3).
        """
        try:
            # Load image
            img = Image.open(image_path)

            # Convert to RGB if needed
            if img.mode != 'RGB':
                img = img.convert('RGB')

            # Resize to model input size
            img = img.resize(self.input_size, Image.Resampling.LANCZOS)

            # Convert to numpy array (float32)
            img_array = np.array(img, dtype=np.float32)

            # Process using verified unified array preprocessor
            batch = self.preprocess_array_for_prediction(img_array)

            logger.info(f"Image preprocessed successfully. Shape: {batch.shape}")
            return batch

        except Exception as e:
            logger.error(f"Error preprocessing image: {str(e)}")
            return None

    def load_image_for_visualization(self, image_path: str) -> Optional[np.ndarray]:
        """
        Load image for visualization purposes (without normalization).
        Returns RGB array in shape (H, W, 3).
        """
        try:
            img = Image.open(image_path)
            if img.mode != 'RGB':
                img = img.convert('RGB')
            img = img.resize(self.input_size, Image.Resampling.LANCZOS)
            return np.array(img)
        except Exception as e:
            logger.error(f"Error loading image for visualization: {str(e)}")
            return None

    def validate_image(self, image_path: str) -> Tuple[bool, Optional[str], Optional[dict]]:
        """
        Validate uploaded image.
        Returns (is_valid, error_message, metadata).
        """
        try:
            img = Image.open(image_path)

            metadata = {
                "format": img.format,
                "mode": img.mode,
                "width": img.width,
                "height": img.height,
                "size_bytes": None
            }

            # Check format
            if img.format not in ['JPEG', 'JPG', 'PNG']:
                return False, f"Unsupported format: {img.format}. Only JPEG and PNG are supported.", None

            # Check dimensions
            if img.width < 50 or img.height < 50:
                return False, "Image too small. Minimum dimensions: 50x50 pixels.", None

            if img.width > 4096 or img.height > 4096:
                return False, "Image too large. Maximum dimensions: 4096x4096 pixels.", None

            return True, None, metadata

        except Exception as e:
            return False, f"Invalid image file: {str(e)}", None

preprocessor = ImagePreprocessor()
