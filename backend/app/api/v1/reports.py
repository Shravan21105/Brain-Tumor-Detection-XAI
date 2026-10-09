import os
import logging
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from ...database.connection import get_db
from ...database.models import Analysis, Report
from ...schemas.analysis import ReportResponse
from ...services.report_generator import report_generator

logger = logging.getLogger(__name__)
router = APIRouter()

@router.post("/reports/{analysis_id}/generate", response_model=ReportResponse)
async def generate_report(analysis_id: str, db: Session = Depends(get_db)):
    """Generate or regenerate a PDF report for a completed analysis."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    if analysis.status != "completed":
        raise HTTPException(status_code=400, detail="Analysis must be completed before generating report")

    pdf_path = report_generator.generate_pdf(analysis)
    if not pdf_path or not os.path.exists(pdf_path):
        raise HTTPException(status_code=500, detail="Failed to generate PDF report")

    file_size = os.path.getsize(pdf_path)

    # Check if report record already exists
    report = db.query(Report).filter(Report.analysis_id == analysis_id).first()
    if report:
        report.pdf_path = pdf_path
        report.file_size_bytes = file_size
        report.status = "completed"
    else:
        report = Report(
            analysis_id=analysis_id,
            pdf_path=pdf_path,
            status="completed",
            file_size_bytes=file_size
        )
        db.add(report)

    db.commit()
    db.refresh(report)
    return report

@router.get("/reports/{analysis_id}", response_model=ReportResponse)
async def get_report_meta(analysis_id: str, db: Session = Depends(get_db)):
    """Get metadata for a report."""
    report = db.query(Report).filter(Report.analysis_id == analysis_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found for this analysis")
    return report

@router.get("/reports/{analysis_id}/download")
async def download_report(analysis_id: str, db: Session = Depends(get_db)):
    """Download the PDF report file."""
    analysis = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis not found")

    report = db.query(Report).filter(Report.analysis_id == analysis_id).first()
    if not report or not os.path.exists(report.pdf_path):
        # Auto-generate if missing
        pdf_path = report_generator.generate_pdf(analysis)
        if not pdf_path or not os.path.exists(pdf_path):
            raise HTTPException(status_code=404, detail="Report PDF file not found and could not be generated")
        file_size = os.path.getsize(pdf_path)
        if not report:
            report = Report(
                analysis_id=analysis_id,
                pdf_path=pdf_path,
                status="completed",
                file_size_bytes=file_size
            )
            db.add(report)
            db.commit()

    return FileResponse(
        path=report.pdf_path,
        filename=f"NeuroXAI_Report_{analysis_id[:8]}.pdf",
        media_type="application/pdf"
    )
