import os
import pytest
import numpy as np
from ..app.ml.model_loader import model_service
from ..app.ml.preprocessing import preprocessor
from ..app.ml.inference import inference_service
from ..app.ml.gradcam import gradcam_service
from ..app.core.config import settings

def test_model_loader():
    """Verify that the VGG16 model loads properly."""
    assert os.path.exists(settings.MODEL_PATH), f"Model not found at {settings.MODEL_PATH}"
    is_loaded = model_service.load_model()
    assert is_loaded is True
    assert model_service.is_ready is True
    assert model_service.model is not None
    assert len(settings.CLASS_NAMES) == 4

def test_preprocessing_output_shape():
    """Test that preprocessed images match VGG16 input dimensions (1, 224, 224, 3)."""
    sample_mri = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../MRI Data/Testing/glioma/Te-gl_1.jpg"))
    if os.path.exists(sample_mri):
        preprocessed = preprocessor.preprocess_for_prediction(sample_mri)
        assert preprocessed is not None
        assert preprocessed.shape == (1, 224, 224, 3)
        assert preprocessed.dtype == np.float32
        assert preprocessed.min() >= 0.0
        assert preprocessed.max() <= 1.0

def test_inference_and_prediction():
    """Test inference on sample test image."""
    sample_mri = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../MRI Data/Testing/glioma/Te-gl_1.jpg"))
    if os.path.exists(sample_mri):
        model_service.load_model()
        result = inference_service.predict(sample_mri)
        assert result is not None
        assert "predicted_class" in result
        assert result["predicted_class"] in settings.CLASS_NAMES
        assert "confidence" in result
        assert 0.0 <= result["confidence"] <= 1.0
        assert len(result["probabilities"]) == 4

def test_gradcam_generation():
    """Test Grad-CAM heatmap calculation."""
    sample_mri = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../MRI Data/Testing/glioma/Te-gl_1.jpg"))
    if os.path.exists(sample_mri):
        model_service.load_model()
        heatmap = gradcam_service.generate_gradcam(sample_mri, target_class_idx=0)
        assert heatmap is not None
        assert len(heatmap.shape) == 2
        assert heatmap.min() >= 0.0
        assert heatmap.max() <= 1.0
