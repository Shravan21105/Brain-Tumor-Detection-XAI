from pydantic import BaseModel, Field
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
    heatmap_path: Optional[str] = None
    overlay_path: Optional[str] = None
    visualization_path: Optional[str] = None
    error_message: Optional[str] = None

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
    pdf_path: str
    created_at: datetime
    status: str
    file_size_bytes: Optional[int] = None

    class Config:
        from_attributes = True

# Main Analysis Schemas
class AnalysisCreate(BaseModel):
    original_filename: str

class AnalysisResponse(BaseModel):
    id: str
    original_filename: str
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

    class Config:
        from_attributes = True

# Health Check Schemas
class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    environment: str

class ModelHealthResponse(BaseModel):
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

    class Config:
        from_attributes = True

class HistoryResponse(BaseModel):
    total_count: int
    completed_count: int
    failed_count: int
    latest_date: Optional[datetime] = None
    analyses: List[AnalysisSummary]
