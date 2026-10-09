from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON, Text, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from .connection import Base

class Analysis(Base):
    """Main analysis record."""
    __tablename__ = "analyses"

    id = Column(String, primary_key=True, index=True)
    original_filename = Column(String, nullable=False)
    stored_image_path = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="pending")  # pending, processing, completed, failed

    # Model & Prediction
    model_name = Column(String, default="VGG16")
    model_version = Column(String, default="1.0.0")
    predicted_class = Column(String, nullable=True)
    predicted_index = Column(Integer, nullable=True)
    confidence = Column(Float, nullable=True)

    # Error tracking
    error_message = Column(Text, nullable=True)

    # Relationships
    probabilities = relationship("ClassProbability", back_populates="analysis", cascade="all, delete-orphan")
    xai_results = relationship("XAIResult", back_populates="analysis", cascade="all, delete-orphan")
    reliability_results = relationship("ReliabilityResult", back_populates="analysis", cascade="all, delete-orphan")
    report = relationship("Report", back_populates="analysis", uselist=False, cascade="all, delete-orphan")

class ClassProbability(Base):
    """Class probability distribution."""
    __tablename__ = "class_probabilities"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(String, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False)
    class_name = Column(String, nullable=False)
    probability = Column(Float, nullable=False)

    analysis = relationship("Analysis", back_populates="probabilities")

class XAIResult(Base):
    """Explainable AI results (Grad-CAM, Grad-CAM++, SHAP, LIME)."""
    __tablename__ = "xai_results"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(String, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False)
    method_name = Column(String, nullable=False)  # gradcam, gradcam_pp, shap, lime
    status = Column(String, default="pending")  # pending, completed, failed

    # Storage references
    heatmap_path = Column(String, nullable=True)
    overlay_path = Column(String, nullable=True)
    visualization_path = Column(String, nullable=True)

    # Metadata
    processing_time_seconds = Column(Float, nullable=True)
    parameters = Column(JSON, nullable=True)
    error_message = Column(Text, nullable=True)

    analysis = relationship("Analysis", back_populates="xai_results")

class ReliabilityResult(Base):
    """Reliability analysis results."""
    __tablename__ = "reliability_results"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(String, ForeignKey("analyses.id", ondelete="CASCADE"), nullable=False)
    metric_name = Column(String, nullable=False)  # faithfulness, stability, consistency, shortcut
    status = Column(String, default="pending")

    score = Column(Float, nullable=True)
    metrics_data = Column(JSON, nullable=True)
    interpretation = Column(Text, nullable=True)
    error_message = Column(Text, nullable=True)

    analysis = relationship("Analysis", back_populates="reliability_results")

class Report(Base):
    """PDF Report metadata."""
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(String, ForeignKey("analyses.id", ondelete="CASCADE"), unique=True, nullable=False)
    pdf_path = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    status = Column(String, default="completed")
    file_size_bytes = Column(Integer, nullable=True)

    analysis = relationship("Analysis", back_populates="report")
