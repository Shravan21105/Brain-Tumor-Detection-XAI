import os
from pydantic import BaseModel, Field, computed_field
from typing import List, Dict, Optional, Any
from datetime import datetime

# Class Probability Schemas
class ClassProbabilityBase(BaseModel):
    class_name: str
    probability: float

class ClassProbabilityResponse(ClassProbabilityBase):
    id: int
    analysis_id: str

    class Config:
        from_attributes = True

# XAI Result Schemas
class XAIResultBase(BaseModel):
    method_name: str
    status: str
    processing_time_seconds: Optional[float] = None
    parameters: Optional[Dict[str, Any]] = None

class XAIResultResponse(XAIResultBase):
    id: int
    analysis_id: str
    heatmap_path: Optional[str] = Field(None, exclude=True)
    overlay_path: Optional[str] = Field(None, exclude=True)
    visualization_path: Optional[str] = Field(None, exclude=True)
    error_message: Optional[str] = None

    @computed_field
    def heatmap_url(self) -> Optional[str]:
        if self.heatmap_path:
            return f"/api/v1/static/analyses/{os.path.basename(self.heatmap_path)}"
        return None

    @computed_field
    def colored_heatmap_url(self) -> Optional[str]:
        if self.heatmap_path:
            return f"/api/v1/static/analyses/{os.path.basename(self.heatmap_path)}"
        return None

    @computed_field
    def overlay_url(self) -> Optional[str]:
        if self.overlay_path:
            return f"/api/v1/static/analyses/{os.path.basename(self.overlay_path)}"
        return None

    @computed_field
    def visualization_url(self) -> Optional[str]:
        if self.visualization_path:
            return f"/api/v1/static/analyses/{os.path.basename(self.visualization_path)}"
        return None

    class Config:
        from_attributes = True

# Reliability Result Schemas
class ReliabilityResultBase(BaseModel):
    metric_name: str
    status: str
    score: Optional[float] = None
    metrics_data: Optional[Dict[str, Any]] = None
    interpretation: Optional[str] = None

class ReliabilityResultResponse(ReliabilityResultBase):
    id: int
    analysis_id: str
    error_message: Optional[str] = None

    class Config:
        from_attributes = True

# Report Schemas
class ReportResponse(BaseModel):
    id: int
    analysis_id: str
    pdf_path: str = Field(..., exclude=True)
    created_at: datetime
    status: str
    file_size_bytes: Optional[int] = None

    class Config:
        from_attributes = True

# Scientific Explanation Schemas
class MedicalReferenceItem(BaseModel):
    source_name: str
    title: str
    url: str
    organization: str
    publication_or_review_date: Optional[str] = None
    key_claim: str
    relevance_to_class: str
    access_date: Optional[str] = None

class AnatomicalContextData(BaseModel):
    class_name: str
    organ_tissue_origin: str
    typical_distribution: str
    axial_relationship: str
    radiological_considerations: str
    verified_references: List[MedicalReferenceItem] = []
    clinical_caution: str

class SpatialMetrics(BaseModel):
    iou: Optional[float] = None
    dice_coefficient: Optional[float] = None
    heatmap_mass_in_lesion: Optional[float] = None
    centroid_distance_pixels: Optional[float] = None
    mask_source: Optional[str] = None
    mask_provenance: Optional[str] = None

class AnatomicalComparisonData(BaseModel):
    status: str  # potential_consistency | possible_mismatch | insufficient_evidence
    status_label: str
    comparison_mode: str  # mode_1_annotation_supported | mode_2_no_annotation
    annotation_available: bool
    metrics: Optional[SpatialMetrics] = None
    comparison_rationale: str
    limitations: List[str] = []

class MethodObservation(BaseModel):
    method_name: str
    available: bool
    prominent_quadrant: Optional[str] = None
    centroid_coordinates: Optional[List[float]] = None
    concentration_type: Optional[str] = None
    energy_concentration_ratio: Optional[float] = None
    background_attention_ratio: Optional[float] = None
    high_activation_area_pct: Optional[float] = None
    summary: str

class XAIObservations(BaseModel):
    gradcam: Optional[MethodObservation] = None
    gradcam_plus_plus: Optional[MethodObservation] = None
    shap: Optional[MethodObservation] = None
    lime: Optional[MethodObservation] = None
    inter_method_agreement: str
    border_background_attention: str

class ReliabilitySummaryData(BaseModel):
    faithfulness: Optional[Dict[str, Any]] = None
    stability: Optional[Dict[str, Any]] = None
    consistency: Optional[Dict[str, Any]] = None
    shortcut_sensitivity: Optional[Dict[str, Any]] = None
    overall_confidence_verdict: str

class HumanExplanationData(BaseModel):
    model_config = {"protected_namespaces": ()}
    prediction: str
    model_evidence: str
    medical_context: str
    comparison: str
    reliability: str
    limitations: str

class EvidenceTableRow(BaseModel):
    observation: str
    evidence_source: str
    actual_result: str
    interpretation: str
    limitations: str

class ScientificExplanationResponse(BaseModel):
    model_config = {
        "from_attributes": True,
        "protected_namespaces": ()
    }
    id: Optional[int] = None
    analysis_id: str
    created_at: datetime
    status: str
    model_name: str
    model_version: Optional[str] = None
    predicted_class: str
    predicted_probability: float
    top_margin: float
    class_probabilities: Dict[str, float]
    xai_observations: XAIObservations
    anatomical_context: AnatomicalContextData
    anatomical_comparison: AnatomicalComparisonData
    reliability_summary: ReliabilitySummaryData
    human_explanation: HumanExplanationData
    evidence_table: List[EvidenceTableRow]
    metadata_info: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None

class AnatomicalComparisonRequest(BaseModel):
    annotation_name: Optional[str] = "User-Provided Lesion Annotation"
    annotation_mask_base64: Optional[str] = None  # Base64 encoded 2D binary mask
    bounding_box: Optional[List[int]] = None  # [xmin, ymin, xmax, ymax]
    provenance: Optional[str] = "Manual ROI Annotation"

# Main Analysis Schemas
class AnalysisCreate(BaseModel):
    original_filename: str

class AnalysisResponse(BaseModel):
    model_config = {
        "from_attributes": True,
        "protected_namespaces": ()
    }
    id: str
    original_filename: str
    stored_image_path: Optional[str] = Field(None, exclude=True)
    created_at: datetime
    status: str
    model_name: str
    model_version: str
    predicted_class: Optional[str] = None
    predicted_index: Optional[int] = None
    confidence: Optional[float] = None
    error_message: Optional[str] = None

    probabilities: List[ClassProbabilityResponse] = []
    xai_results: List[XAIResultResponse] = []
    reliability_results: List[ReliabilityResultResponse] = []
    report: Optional[ReportResponse] = None
    scientific_explanation: Optional[ScientificExplanationResponse] = None

    @computed_field
    def original_image_url(self) -> Optional[str]:
        if self.stored_image_path:
            return f"/api/v1/static/uploads/{os.path.basename(self.stored_image_path)}"
        return None

# Health Check Schemas
class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str

class ModelHealthResponse(BaseModel):
    model_config = {"protected_namespaces": ()}
    status: str
    model_name: str
    is_ready: bool
    metadata: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None

class DatabaseHealthResponse(BaseModel):
    status: str
    connected: bool
    error_message: Optional[str] = None

# History List Schema
class AnalysisSummary(BaseModel):
    id: str
    original_filename: str
    created_at: datetime
    status: str
    predicted_class: Optional[str] = None
    confidence: Optional[float] = None
    has_report: bool = False
    has_xai: bool = False
    has_reliability: bool = False
    has_scientific_explanation: bool = False

    class Config:
        from_attributes = True

class HistoryResponse(BaseModel):
    total_count: int
    completed_count: int
    failed_count: int
    latest_date: Optional[datetime] = None
    analyses: List[AnalysisSummary]
