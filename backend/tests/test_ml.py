import os
import pytest
import numpy as np
from app.ml.model_loader import model_service
from app.ml.preprocessing import preprocessor
from app.ml.inference import inference_service
from app.ml.gradcam import gradcam_service
from app.ml.explainability import shap_service, lime_service
from app.ml.reliability import reliability_analyzer
from app.core.config import settings

SAMPLE_MRI = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../MRI Data/Testing/glioma/Te-gl_1.jpg"))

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
    if os.path.exists(SAMPLE_MRI):
        preprocessed = preprocessor.preprocess_for_prediction(SAMPLE_MRI)
        assert preprocessed is not None
        assert preprocessed.shape == (1, 224, 224, 3)
        assert preprocessed.dtype == np.float32

def test_inference_and_prediction():
    """Test inference on sample test image."""
    if os.path.exists(SAMPLE_MRI):
        model_service.load_model()
        result = inference_service.predict(SAMPLE_MRI)
        assert result is not None
        assert "predicted_class" in result
        assert result["predicted_class"] in settings.CLASS_NAMES
        assert "confidence" in result
        assert 0.0 <= result["confidence"] <= 1.0
        assert len(result["probabilities"]) == 4

def test_gradcam_generation():
    """Test Grad-CAM heatmap calculation."""
    if os.path.exists(SAMPLE_MRI):
        model_service.load_model()
        heatmap = gradcam_service.generate_gradcam(SAMPLE_MRI, target_class_idx=1)
        assert heatmap is not None
        assert len(heatmap.shape) == 2
        assert heatmap.min() >= 0.0
        assert heatmap.max() <= 1.0

def test_gradcam_plusplus_generation():
    """Test authentic Grad-CAM++ calculation."""
    if os.path.exists(SAMPLE_MRI):
        model_service.load_model()
        heatmap_pp = gradcam_service.generate_gradcam_plusplus(SAMPLE_MRI, target_class_idx=1)
        assert heatmap_pp is not None
        assert len(heatmap_pp.shape) == 2
        assert heatmap_pp.min() >= 0.0
        assert heatmap_pp.max() <= 1.0

def test_preprocessing_batch_arrays():
    """Test that array preprocessing handles single and batched arrays properly."""
    dummy_single = np.random.randint(0, 256, (224, 224, 3), dtype=np.uint8)
    processed_single = preprocessor.preprocess_array_for_prediction(dummy_single)
    assert processed_single.shape == (1, 224, 224, 3)
    assert processed_single.dtype == np.float32

    dummy_batch = np.random.randint(0, 256, (5, 224, 224, 3), dtype=np.uint8)
    processed_batch = preprocessor.preprocess_array_for_prediction(dummy_batch)
    assert processed_batch.shape == (5, 224, 224, 3)
    assert processed_batch.dtype == np.float32
    assert np.all(np.isfinite(processed_batch))

def test_lime_generation():
    """Test authentic LIME superpixel explanation and artifact generation."""
    if os.path.exists(SAMPLE_MRI):
        model_service.load_model()
        result = lime_service.generate_lime_explanation(SAMPLE_MRI, target_class_idx=1, num_samples=15, num_features=5)
        assert result is not None
        mask, boundaries, orig, meta = result
        assert mask.shape == (224, 224)
        assert boundaries.shape == (224, 224, 3)
        assert orig.shape == (224, 224, 3)
        assert "explainer" in meta
        assert "top_features" in meta
        assert meta["target_class_idx"] == 1

        # Test saving and validating figure
        test_out = os.path.join(settings.ANALYSIS_FOLDER, "test_lime_unit.png")
        os.makedirs(settings.ANALYSIS_FOLDER, exist_ok=True)
        saved = lime_service.save_lime_visualization(
            test_out,
            orig,
            boundaries,
            mask,
            "glioma",
            pos_neg_overlay=meta.get("pos_neg_overlay")
        )
        assert saved is True
        assert os.path.exists(test_out)
        assert os.path.getsize(test_out) > 0

def test_reliability_faithfulness():
    """Test Faithfulness deletion and insertion trajectory calculation."""
    if os.path.exists(SAMPLE_MRI):
        model_service.load_model()
        heatmap = gradcam_service.generate_gradcam(SAMPLE_MRI, target_class_idx=1)
        assert heatmap is not None
        faith = reliability_analyzer.compute_faithfulness(SAMPLE_MRI, heatmap, target_class_idx=1, num_steps=5)
        assert faith is not None
        assert "faithfulness_score" in faith
        assert "trajectory" in faith
        assert len(faith["trajectory"]["percentages"]) == 6

def test_reliability_shortcut_audits():
    """Test controlled shortcut-learning audits."""
    if os.path.exists(SAMPLE_MRI):
        model_service.load_model()
        shortcuts = reliability_analyzer.compute_shortcut_audits(SAMPLE_MRI, target_class_idx=1)
        assert shortcuts is not None
        assert shortcuts["total_audits"] == 5
        assert len(shortcuts["audits"]) == 5
