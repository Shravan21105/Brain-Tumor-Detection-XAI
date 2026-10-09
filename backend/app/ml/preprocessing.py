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

    def preprocess_for_prediction(self, image_path: str) -> Optional[np.ndarray]:
        """
        Preprocess image for VGG16 prediction.
        Returns preprocessed array ready for model inference.
        """
        try:
            # Load image
            img = Image.open(image_path)

            # Convert to RGB if needed
            if img.mode != 'RGB':
                img = img.convert('RGB')

            # Resize to model input size
            img = img.resize(self.input_size, Image.Resampling.LANCZOS)

            # Convert to numpy array
            img_array = np.array(img)

            # Normalize pixel values to [0, 1]
            img_array = img_array.astype(np.float32) / 255.0

            # Add batch dimension
            img_array = np.expand_dims(img_array, axis=0)

            logger.info(f"Image preprocessed successfully. Shape: {img_array.shape}")
            return img_array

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
