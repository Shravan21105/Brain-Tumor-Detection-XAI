import os
import tensorflow as tf
import keras
from typing import Optional, Dict, Any
import logging
from ..core.config import settings

logger = logging.getLogger(__name__)

class ModelService:
    _instance: Optional['ModelService'] = None
    _model: Optional['tf.keras.Model'] = None
    _is_ready: bool = False
    _metadata: Dict[str, Any] = {}
    _error_message: Optional[str] = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super(ModelService, cls).__new__(cls)
        return cls._instance

    def load_model(self) -> bool:
        """Loads the VGG16 model from the configured path."""
        try:
            model_path = settings.MODEL_PATH
            logger.info(f"Loading VGG16 model from: {model_path}")

            if not os.path.exists(model_path):
                self._error_message = f"Model file not found at {model_path}"
                logger.error(self._error_message)
                self._is_ready = False
                return False

            self._model = keras.saving.load_model(model_path)
            self._is_ready = True
            self._error_message = None

            # Extract metadata
            self._metadata = {
                "name": "VGG16 Brain Tumor Classifier",
                "framework": "TensorFlow/Keras",
                "tf_version": tf.__version__,
                "input_shape": list(self._model.input_shape),
                "output_shape": list(self._model.output_shape),
                "num_classes": len(settings.CLASS_NAMES),
                "classes": settings.CLASS_NAMES,
                "layers_count": len(self._model.layers),
                "target_layer_name": self._find_target_layer()
            }

            logger.info("VGG16 model loaded successfully")
            return True

        except Exception as e:
            self._error_message = f"Failed to load model: {str(e)}"
            logger.error(self._error_message)
            self._is_ready = False
            return False

    def _find_target_layer(self) -> str:
        """Finds the last convolutional layer for Grad-CAM."""
        if not self._model:
            return "block5_conv3"
        # Check nested submodels (such as vgg16) first
        for layer in self._model.layers:
            if hasattr(layer, "layers"):
                for sub_layer in reversed(layer.layers):
                    if isinstance(sub_layer, tf.keras.layers.Conv2D):
                        return sub_layer.name
            elif isinstance(layer, tf.keras.layers.Conv2D):
                return layer.name
        return "block5_conv3"

    @property
    def model(self) -> Optional['tf.keras.Model']:
        return self._model

    @property
    def is_ready(self) -> bool:
        return self._is_ready

    @property
    def metadata(self) -> Dict[str, Any]:
        return self._metadata

    @property
    def error_message(self) -> Optional[str]:
        return self._error_message

model_service = ModelService()
