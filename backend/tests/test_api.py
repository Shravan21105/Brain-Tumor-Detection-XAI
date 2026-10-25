import os
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings
from app.ml.preprocessing import preprocessor

client = TestClient(app)

SAMPLE_MRI = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../MRI Data/Testing/glioma/Te-gl_1.jpg"))

def test_health_endpoints():
    """Test standard health check endpoint."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["app_name"] == "NeuroXAI"
    assert "version" in data

def test_model_health():
    """Test model health check endpoint."""
    response = client.get("/api/v1/health/model")
    assert response.status_code == 200
    data = response.json()
    assert data["model_name"] == "VGG16"
    assert "is_ready" in data

def test_database_health():
    """Test database health check endpoint."""
    response = client.get("/api/v1/health/database")
    assert response.status_code == 200
    data = response.json()
    assert "connected" in data

def test_preprocessing_validation():
    """Test image validator on valid and invalid files."""
    if os.path.exists(SAMPLE_MRI):
        is_valid, err, meta = preprocessor.validate_image(SAMPLE_MRI)
        assert is_valid is True
        assert err is None
        assert meta["format"] in ["JPEG", "JPG", "PNG"]

def test_history_endpoint():
    """Test retrieval of history records."""
    response = client.get("/api/v1/history")
    assert response.status_code == 200
    data = response.json()
    assert "total_count" in data
    assert "completed_count" in data
    assert "failed_count" in data
    assert isinstance(data["analyses"], list)

def test_analysis_not_found():
    """Test 404 on nonexistent analysis."""
    response = client.get("/api/v1/analysis/nonexistent-id-12345")
    assert response.status_code == 404

def test_full_pipeline_analysis_xai_reliability():
    """Integration test: Create analysis -> Generate XAI -> Generate Reliability -> Generate Report."""
    if not os.path.exists(SAMPLE_MRI):
        pytest.skip("Sample MRI image not found")

    from app.ml.model_loader import model_service
    model_service.load_model()

    # 1. Upload MRI
    with open(SAMPLE_MRI, "rb") as f:
        response = client.post(
            "/api/v1/analysis",
            files={"file": ("test_mri.jpg", f, "image/jpeg")}
        )
    assert response.status_code == 201
    analysis_data = response.json()
    analysis_id = analysis_data["id"]
    assert analysis_data["status"] == "completed"
    assert analysis_data["predicted_class"] in settings.CLASS_NAMES
    assert len(analysis_data["probabilities"]) == 4

    # 2. Status endpoint
    status_resp = client.get(f"/api/v1/analysis/{analysis_id}/status")
    assert status_resp.status_code == 200
    status_data = status_resp.json()
    assert status_data["analysis_id"] == analysis_id

    # 3. Generate XAI (Grad-CAM, Grad-CAM++, SHAP, LIME)
    xai_resp = client.post(f"/api/v1/analysis/{analysis_id}/xai")
    assert xai_resp.status_code == 200
    xai_data = xai_resp.json()
    assert len(xai_data["xai_results"]) >= 2
    # Verify Grad-CAM exists and has URLs
    gcam = next((x for x in xai_data["xai_results"] if x["method_name"] == "gradcam"), None)
    assert gcam is not None
    assert gcam["status"] == "completed"
    assert gcam["heatmap_url"] is not None

    # 4. Generate Reliability
    rel_resp = client.post(f"/api/v1/analysis/{analysis_id}/reliability")
    assert rel_resp.status_code == 200
    rel_data = rel_resp.json()
    assert len(rel_data["reliability_results"]) >= 2

    # 5. Generate Report
    rep_resp = client.post(f"/api/v1/reports/{analysis_id}/generate")
    assert rep_resp.status_code == 200
    rep_data = rep_resp.json()
    assert rep_data["status"] == "completed"

    # 6. Clean up: Delete analysis
    del_resp = client.delete(f"/api/v1/analysis/{analysis_id}")
    assert del_resp.status_code == 200
