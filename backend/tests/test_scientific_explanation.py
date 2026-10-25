import os
import pytest
import numpy as np
import cv2
from fastapi.testclient import TestClient

from app.main import app
from app.services.scientific_explanation_service import (
    scientific_explanation_service, 
    VERIFIED_MEDICAL_REFERENCES
)

client = TestClient(app)

def test_medical_references_catalogue():
    """Verify that all 4 tumor categories have verified medical literature references."""
    for class_key in ["meningioma", "glioma", "pituitary", "notumor"]:
        assert class_key in VERIFIED_MEDICAL_REFERENCES
        data = VERIFIED_MEDICAL_REFERENCES[class_key]
        assert "organ_tissue_origin" in data and len(data["organ_tissue_origin"]) > 10
        assert "typical_distribution" in data and len(data["typical_distribution"]) > 10
        assert "axial_relationship" in data
        assert "radiological_considerations" in data
        assert "clinical_caution" in data
        assert len(data["verified_references"]) >= 2
        for ref in data["verified_references"]:
            assert ref["url"].startswith("https://")
            assert "title" in ref and len(ref["title"]) > 5
            assert "key_claim" in ref and len(ref["key_claim"]) > 10
            assert "source_name" in ref

def test_spatial_analysis_quantification(tmp_path):
    """Test authentic spatial quantification on synthetic focal and diffuse heatmaps."""
    # 1. Create a synthetic focal heatmap centered in upper-right quadrant
    h, w = 224, 224
    focal_hmap = np.zeros((h, w), dtype=np.uint8)
    cv2.circle(focal_hmap, (170, 60), 25, 255, -1)
    focal_path = str(tmp_path / "focal_heatmap.png")
    cv2.imwrite(focal_path, focal_hmap)

    stats = scientific_explanation_service.analyze_heatmap_spatial_properties(focal_path)
    assert stats["available"] is True
    assert "Upper-Right" in stats["prominent_quadrant"]
    assert stats["centroid_coordinates"][0] > 0.5  # x > center
    assert stats["centroid_coordinates"][1] < 0.5  # y < center (upper)
    assert stats["concentration_type"] in ["concentrated", "moderately_concentrated"]
    assert stats["background_attention_ratio"] < 0.20

    # 2. Test missing file gracefully
    missing_stats = scientific_explanation_service.analyze_heatmap_spatial_properties(str(tmp_path / "nonexistent.png"))
    assert missing_stats["available"] is False

def test_anatomical_comparison_mode_2():
    """Verify Mode 2 returns 'insufficient_evidence' when no annotation is provided."""
    comp = scientific_explanation_service.compute_annotation_comparison(
        heatmap_path=None,
        annotation_mask=None
    )
    assert comp["status"] == "insufficient_evidence"
    assert comp["comparison_mode"] == "mode_2_no_annotation"
    assert comp["annotation_available"] is False
    assert comp["metrics"] is None
    assert len(comp["limitations"]) >= 2

def test_anatomical_comparison_mode_1(tmp_path):
    """Verify Mode 1 computes genuine IoU, Dice, mass-in-lesion, and centroid distance."""
    h, w = 224, 224
    hmap = np.zeros((h, w), dtype=np.uint8)
    cv2.circle(hmap, (100, 100), 30, 255, -1)
    hmap_path = str(tmp_path / "test_hmap.png")
    cv2.imwrite(hmap_path, hmap)

    # Coinciding lesion mask (high overlap)
    matching_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.circle(matching_mask, (100, 100), 30, 255, -1)

    comp_match = scientific_explanation_service.compute_annotation_comparison(
        heatmap_path=hmap_path,
        annotation_mask=matching_mask,
        provenance="Test Lesion Mask"
    )
    assert comp_match["status"] == "potential_consistency"
    assert comp_match["comparison_mode"] == "mode_1_annotation_supported"
    assert comp_match["annotation_available"] is True
    m = comp_match["metrics"]
    assert m["iou"] >= 0.8
    assert m["dice_coefficient"] >= 0.8
    assert m["heatmap_mass_in_lesion"] >= 0.8
    assert m["centroid_distance_pixels"] <= 2.0

    # Displaced lesion mask (mismatch)
    displaced_mask = np.zeros((h, w), dtype=np.uint8)
    cv2.circle(displaced_mask, (20, 20), 15, 255, -1)

    comp_displaced = scientific_explanation_service.compute_annotation_comparison(
        heatmap_path=hmap_path,
        annotation_mask=displaced_mask,
        provenance="Displaced Test Mask"
    )
    assert comp_displaced["status"] == "possible_mismatch"
    assert comp_displaced["metrics"]["iou"] < 0.15
    assert comp_displaced["metrics"]["centroid_distance_pixels"] > 50.0

def test_medical_references_api():
    """Test GET /api/v1/medical-references/{class_name}."""
    resp = client.get("/api/v1/medical-references/meningioma")
    assert resp.status_code == 200
    data = resp.json()
    assert data["class_name"] == "Meningioma"
    assert len(data["verified_references"]) >= 2

    # Test with query filter
    resp_filtered = client.get("/api/v1/medical-references/glioma?query=National")
    assert resp_filtered.status_code == 200
    data_filtered = resp_filtered.json()
    assert len(data_filtered["verified_references"]) >= 1
