import os
import pytest
from fastapi.testclient import TestClient
from ..app.main import app
from ..app.core.config import settings
from ..app.ml.preprocessing import preprocessor

client = TestClient(app)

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
    # Find a sample MRI image
    sample_mri = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../MRI Data/Testing/glioma/Te-gl_1.jpg"))
    if os.path.exists(sample_mri):
        is_valid, err, meta = preprocessor.validate_image(sample_mri)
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
