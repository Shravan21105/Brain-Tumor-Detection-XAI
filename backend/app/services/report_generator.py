import os
import logging
from datetime import datetime
from typing import Optional
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image as RLImage, Table, TableStyle, HRFlowable
from reportlab.pdfgen import canvas
from ..database.models import Analysis
from ..core.config import settings

logger = logging.getLogger(__name__)

class NumberedCanvas(canvas.Canvas):
    """Canvas that adds running footer with page numbers."""
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))
        footer_text = f"NeuroXAI Research Report | Page {self._pageNumber} of {page_count}"
        disclaimer = "CONFIDENTIAL & RESEARCH PROTOTYPE ONLY - NOT FOR CLINICAL DIAGNOSIS"
        self.drawString(54, 36, footer_text)
        self.drawRightString(612 - 54, 36, disclaimer)
        self.restoreState()

class ReportGenerator:
    """Generates professional PDF research reports for MRI analyses."""

    def generate_pdf(self, analysis: Analysis) -> Optional[str]:
        try:
            os.makedirs(settings.REPORTS_FOLDER, exist_ok=True)
            output_filename = f"{analysis.id}_report.pdf"
            output_path = os.path.join(settings.REPORTS_FOLDER, output_filename)

            doc = SimpleDocTemplate(
                output_path,
                pagesize=letter,
                leftMargin=54,
                rightMargin=54,
                topMargin=54,
                bottomMargin=54
            )

            styles = getSampleStyleSheet()

            # Custom styles
            title_style = ParagraphStyle(
                'DocTitle',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=20,
                leading=24,
                textColor=colors.HexColor("#1e3a8a")
            )

            subtitle_style = ParagraphStyle(
                'DocSubTitle',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=11,
                leading=14,
                textColor=colors.HexColor("#475569")
            )

            heading_style = ParagraphStyle(
                'SectionHeading',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=14,
                leading=18,
                textColor=colors.HexColor("#1e40af"),
                spaceBefore=12,
                spaceAfter=6
            )

            body_style = ParagraphStyle(
                'Body',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=10,
                leading=14,
                textColor=colors.HexColor("#1e293b")
            )

            disclaimer_style = ParagraphStyle(
                'Disclaimer',
                parent=styles['Normal'],
                fontName='Helvetica-Oblique',
                fontSize=8,
                leading=11,
                textColor=colors.HexColor("#dc2626")
            )

            elements = []

            # Header Banner
            elements.append(Paragraph("NeuroXAI — Brain MRI Research Analysis Report", title_style))
            elements.append(Paragraph("Deep Learning VGG16 Classification with Explainable AI & Reliability Assessment", subtitle_style))
            elements.append(Spacer(1, 10))
            elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#2563eb"), spaceAfter=15))

            # Analysis Meta Table
            created_str = analysis.created_at.strftime("%Y-%m-%d %H:%M:%S UTC") if isinstance(analysis.created_at, datetime) else str(analysis.created_at)
            meta_data = [
                [Paragraph("<b>Analysis ID:</b>", body_style), Paragraph(str(analysis.id), body_style),
                 Paragraph("<b>Date & Time:</b>", body_style), Paragraph(created_str, body_style)],
                [Paragraph("<b>Original Image:</b>", body_style), Paragraph(str(analysis.original_filename), body_style),
                 Paragraph("<b>Model / Architecture:</b>", body_style), Paragraph(f"{analysis.model_name} (Keras)", body_style)],
                [Paragraph("<b>Predicted Class:</b>", body_style), Paragraph(f"<b><font color='#2563eb'>{str(analysis.predicted_class).upper()}</font></b>", body_style),
                 Paragraph("<b>Confidence:</b>", body_style), Paragraph(f"<b>{analysis.confidence * 100:.2f}%</b>" if analysis.confidence else "N/A", body_style)]
            ]
            meta_table = Table(meta_data, colWidths=[100, 150, 100, 154])
            meta_table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
                ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor("#cbd5e1")),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ('TOPPADDING', (0,0), (-1,-1), 4),
                ('BOTTOMPADDING', (0,0), (-1,-1), 4),
            ]))
            elements.append(meta_table)
            elements.append(Spacer(1, 15))

            # Class Probability Distribution
            elements.append(Paragraph("1. Class Probability Distribution", heading_style))
            if analysis.probabilities:
                prob_data = [["Class Name", "Probability", "Status"]]
                for p in analysis.probabilities:
                    is_pred = (p.class_name == analysis.predicted_class)
                    prob_data.append([
                        p.class_name.capitalize().replace("Notumor", "No Tumor"),
                        f"{p.probability * 100:.2f}%",
                        "Predicted Class" if is_pred else "Alternative"
                    ])
                prob_table = Table(prob_data, colWidths=[180, 150, 174])
                prob_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#2563eb")),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 9),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ]))
                elements.append(prob_table)
            elements.append(Spacer(1, 15))

            # Images Section: Original MRI and Grad-CAM
            elements.append(Paragraph("2. MRI & Explainable AI Visualizations", heading_style))
            img_row = []
            if analysis.stored_image_path and os.path.exists(analysis.stored_image_path):
                img_row.append([Paragraph("<b>Original MRI Scan</b>", body_style), RLImage(analysis.stored_image_path, width=150, height=150)])

            # Find Grad-CAM overlay if exists
            for xai in analysis.xai_results:
                if xai.method_name in ["gradcam", "gradcam_plusplus"] and xai.overlay_path and os.path.exists(xai.overlay_path):
                    img_row.append([Paragraph(f"<b>{xai.method_name.upper()} Overlay</b>", body_style), RLImage(xai.overlay_path, width=150, height=150)])
                    break

            if img_row:
                img_table_data = [[item[0] for item in img_row], [item[1] for item in img_row]]
                img_table = Table(img_table_data, colWidths=[250] * len(img_row))
                img_table.setStyle(TableStyle([
                    ('ALIGN', (0,0), (-1,-1), 'CENTER'),
                    ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
                ]))
                elements.append(img_table)
            elements.append(Spacer(1, 15))

            # Reliability Results
            if analysis.reliability_results:
                elements.append(Paragraph("3. XAI Reliability Evaluation", heading_style))
                rel_data = [["Metric", "Status", "Score", "Interpretation"]]
                for r in analysis.reliability_results:
                    rel_data.append([
                        r.metric_name.capitalize(),
                        r.status.capitalize(),
                        f"{r.score:.4f}" if r.score is not None else "N/A",
                        Paragraph(r.interpretation or "-", body_style)
                    ])
                rel_table = Table(rel_data, colWidths=[90, 70, 70, 274])
                rel_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e293b")),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 9),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ]))
                elements.append(rel_table)
                elements.append(Spacer(1, 15))

            # Limitations & Medical Disclaimer
            elements.append(Paragraph("4. Academic Research Disclaimer & Limitations", heading_style))
            disclaimer_text = (
                "<b>RESEARCH PROTOTYPE NOTICE:</b> This report was generated automatically by the NeuroXAI research "
                "system using a deep learning VGG16 model. It is intended solely for scientific research, academic "
                "evaluation, and algorithmic transparency studies. It has NOT been certified, cleared, or validated by any "
                "medical regulatory authority (FDA, EMA, or national health agency) for clinical diagnostic, prognostic, or treatment purposes. "
                "Medical decisions must always be made by qualified healthcare professionals based on verified clinical findings."
            )
            elements.append(Paragraph(disclaimer_text, disclaimer_style))

            doc.build(elements, canvasmaker=NumberedCanvas)
            logger.info(f"PDF report generated successfully at {output_path}")
            return output_path

        except Exception as e:
            logger.error(f"Error generating PDF report: {e}")
            return None

report_generator = ReportGenerator()
