import os
import logging
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from zoneinfo import ZoneInfo

from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, 
    Paragraph, 
    Spacer, 
    Image as RLImage, 
    Table, 
    TableStyle, 
    HRFlowable, 
    KeepTogether
)
from reportlab.pdfgen import canvas

from ..database.models import Analysis
from ..core.config import settings

logger = logging.getLogger(__name__)

IST = ZoneInfo("Asia/Kolkata")

def format_ist(dt: Optional[datetime]) -> str:
    """Format datetime into consistent Indian Standard Time string."""
    if not dt:
        return "N/A"
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt_ist = dt.astimezone(IST)
    return dt_ist.strftime("%d %b %Y, %I:%M %p")

class NumberedCanvas(canvas.Canvas):
    """Canvas that adds clean running header and footer with page numbers."""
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
            self.draw_header_footer(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_header_footer(self, page_count: int):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748b"))

        # Running header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(54, 755, "NeuroXAI — Brain MRI AI Analysis Report")
            self.drawRightString(612 - 54, 755, "Grad-CAM & Grad-CAM++ Attribution Suite")
            self.setStrokeColor(colors.HexColor("#cbd5e1"))
            self.setLineWidth(0.5)
            self.line(54, 748, 612 - 54, 748)

        # Running footer: Clean page number and report context only (no repetitive warnings)
        footer_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(612 - 54, 32, footer_text)
        self.drawString(54, 32, "NeuroXAI Platform • VGG16 Transfer Learning • Dual-Gradient Audit")
        self.setStrokeColor(colors.HexColor("#e2e8f0"))
        self.setLineWidth(0.5)
        self.line(54, 42, 612 - 54, 42)
        self.restoreState()

class ReportGenerator:
    """Generates peer-review quality PDF research reports for MRI analyses."""

    def _get_logo_path(self) -> Optional[str]:
        """Returns path to the NeuroXAI brand logo if available."""
        asset_logo = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "neuroxai_logo.png")
        if os.path.exists(asset_logo):
            return asset_logo
        return None

    def _find_image_path(self, analysis: Analysis, method: str, kind: str = "overlay") -> Optional[str]:
        """Locates authentic saved XAI image on disk, preserving actual attributions."""
        # 1. Search database XAI results
        for xai in getattr(analysis, "xai_results", []):
            if xai.method_name == method and xai.status == "completed":
                if kind == "overlay" and xai.overlay_path and os.path.exists(xai.overlay_path):
                    return xai.overlay_path
                if kind == "heatmap" and xai.heatmap_path and os.path.exists(xai.heatmap_path):
                    return xai.heatmap_path
                if xai.overlay_path and os.path.exists(xai.overlay_path):
                    return xai.overlay_path
                if xai.heatmap_path and os.path.exists(xai.heatmap_path):
                    return xai.heatmap_path

        # 2. Check filesystem conventions
        prefix = f"{analysis.id}_{method}"
        candidates = [
            os.path.join(settings.ANALYSIS_FOLDER, f"{prefix}_{kind}.png"),
            os.path.join(settings.ANALYSIS_FOLDER, f"{prefix}_overlay.png"),
            os.path.join(settings.ANALYSIS_FOLDER, f"{prefix}_heatmap.png"),
        ]
        if method == "gradcam_plusplus":
            candidates.extend([
                os.path.join(settings.ANALYSIS_FOLDER, f"{analysis.id}_gradcam_pp_{kind}.png"),
                os.path.join(settings.ANALYSIS_FOLDER, f"{analysis.id}_gradcam_pp_overlay.png"),
                os.path.join(settings.ANALYSIS_FOLDER, f"{analysis.id}_gradcam_pp_heatmap.png"),
            ])

        for c in candidates:
            if os.path.exists(c):
                return c
        return None

    def generate_pdf(self, analysis: Analysis) -> Optional[str]:
        try:
            os.makedirs(settings.REPORTS_FOLDER, exist_ok=True)
            output_filename = f"{analysis.id}_report.pdf"
            output_path = os.path.join(settings.REPORTS_FOLDER, output_filename)

            report_gen_time = datetime.now(timezone.utc)

            doc = SimpleDocTemplate(
                output_path,
                pagesize=letter,
                leftMargin=54,
                rightMargin=54,
                topMargin=54,
                bottomMargin=54
            )

            styles = getSampleStyleSheet()

            # Custom typography & color palette
            title_style = ParagraphStyle(
                'DocTitle',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=18,
                leading=22,
                textColor=colors.HexColor("#0f172a")
            )

            subtitle_style = ParagraphStyle(
                'DocSubTitle',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=9.5,
                leading=13,
                textColor=colors.HexColor("#475569")
            )

            section_heading_style = ParagraphStyle(
                'SectionHeading',
                parent=styles['Normal'],
                fontName='Helvetica-Bold',
                fontSize=11.5,
                leading=15,
                textColor=colors.HexColor("#1e3a8a"),
                spaceBefore=12,
                spaceAfter=5
            )

            body_style = ParagraphStyle(
                'Body',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=8.5,
                leading=12,
                textColor=colors.HexColor("#1e293b")
            )

            caption_style = ParagraphStyle(
                'Caption',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=7.5,
                leading=10,
                textColor=colors.HexColor("#475569"),
                alignment=1
            )

            callout_style = ParagraphStyle(
                'Callout',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=8,
                leading=11.5,
                textColor=colors.HexColor("#334155")
            )

            disclaimer_style = ParagraphStyle(
                'Disclaimer',
                parent=styles['Normal'],
                fontName='Helvetica',
                fontSize=7.5,
                leading=11,
                textColor=colors.HexColor("#475569")
            )

            elements = []

            # =========================================================
            # SECTION 1 — Cover and Report Metadata with Authentic Logo
            # =========================================================
            logo_path = self._get_logo_path()
            if logo_path:
                # 343x96 native aspect ratio (3.573:1)
                logo_img = RLImage(logo_path, width=135, height=38)
                header_table_data = [
                    [
                        logo_img,
                        Paragraph("<font size='8' color='#64748b'><b>Brain MRI AI Analysis Report</b><br/>Protocol: VGG16 Dual-Attribution Audit</font>", ParagraphStyle('HRight', parent=body_style, alignment=2))
                    ]
                ]
            else:
                header_table_data = [
                    [
                        Paragraph("<b>NeuroXAI Research Platform</b><br/><font size='8' color='#64748b'>Brain Tumor Explainable AI & Reliability System</font>", body_style),
                        Paragraph("<font size='8' color='#64748b'><b>Brain MRI AI Analysis Report</b><br/>Protocol: VGG16 Dual-Attribution Audit</font>", ParagraphStyle('HRight', parent=body_style, alignment=2))
                    ]
                ]

            header_table = Table(header_table_data, colWidths=[200, 304])
            header_table.setStyle(TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
            ]))
            elements.append(header_table)
            elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#1e3a8a"), spaceAfter=8))

            elements.append(Paragraph("Brain MRI AI Analysis Report", title_style))
            elements.append(Paragraph("Automated Deep Learning Classification, Visual Attribution, and Reliability Assessment", subtitle_style))
            elements.append(Spacer(1, 8))

            analysis_created_ist = format_ist(analysis.created_at)
            report_generated_ist = format_ist(report_gen_time)

            meta_data = [
                [
                    Paragraph("<b>Analysis Identifier:</b>", body_style), 
                    Paragraph(f"<font face='Courier' size='7.5'>{analysis.id}</font>", body_style),
                    Paragraph("<b>Report Generated:</b>", body_style), 
                    Paragraph(report_generated_ist, body_style)
                ],
                [
                    Paragraph("<b>Original MRI Filename:</b>", body_style), 
                    Paragraph(str(analysis.original_filename or "N/A"), body_style),
                    Paragraph("<b>Analysis Creation:</b>", body_style), 
                    Paragraph(analysis_created_ist, body_style)
                ],
                [
                    Paragraph("<b>Model Architecture:</b>", body_style), 
                    Paragraph(f"{analysis.model_name} (Transfer Learning)", body_style),
                    Paragraph("<b>Model Version:</b>", body_style), 
                    Paragraph(f"v{analysis.model_version or '1.0.0'}", body_style)
                ],
                [
                    Paragraph("<b>Active XAI Methods:</b>", body_style), 
                    Paragraph("Grad-CAM &bull; Grad-CAM++", body_style),
                    Paragraph("<b>Target Timezone:</b>", body_style), 
                    Paragraph("Asia/Kolkata (IST, UTC+05:30)", body_style)
                ]
            ]
            meta_table = Table(meta_data, colWidths=[120, 142, 110, 132])
            meta_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 3.5),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
            ]))
            elements.append(meta_table)
            elements.append(Spacer(1, 8))

            # =========================================================
            # SECTION 2 — Classification Summary (Bug-Free Clean Layout)
            # =========================================================
            elements.append(Paragraph("1. Model Classification Summary", section_heading_style))
            
            pred_class_label = (analysis.predicted_class or "Unknown").capitalize()
            if pred_class_label.lower() == "notumor":
                pred_class_label = "No Tumor"

            pred_confidence_pct = (analysis.confidence * 100) if analysis.confidence else 0.0

            summary_box_data = [
                [
                    Paragraph(f"<b>Predicted Diagnostic Class:</b><br/><font size='13' color='#1e3a8a'><b>{pred_class_label}</b></font>", body_style),
                    Paragraph(f"<b>Output Softmax Score:</b><br/><font size='13' color='#059669'><b>{pred_confidence_pct:.2f}%</b></font>", body_style),
                    Paragraph("<b>Score Semantics:</b><br/><font size='7.5' color='#64748b'>Uncalibrated model output score; does not represent calibrated clinical risk.</font>", body_style)
                ]
            ]
            summary_box = Table(summary_box_data, colWidths=[180, 140, 184])
            summary_box.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#eff6ff")),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#bfdbfe")),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#dbeafe")),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 5),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
            ]))
            elements.append(summary_box)
            elements.append(Spacer(1, 6))

            # 4-class output distribution table (Clean vector visual bar, no raw markup)
            if analysis.probabilities:
                prob_rows = [
                    [
                        Paragraph("<b>Brain Pathology Class</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white)),
                        Paragraph("<b>Model Output</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white)),
                        Paragraph("<b>Score Distribution</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white)),
                        Paragraph("<b>Outcome</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white))
                    ]
                ]
                sorted_probs = sorted(analysis.probabilities, key=lambda x: x.probability, reverse=True)
                for p in sorted_probs:
                    is_pred = (p.class_name.lower() == (analysis.predicted_class or "").lower())
                    c_label = p.class_name.capitalize().replace("Notumor", "No Tumor")
                    score_val = p.probability * 100
                    
                    # Clean vector horizontal bar cell
                    fill_w = max(2, int((score_val / 100.0) * 130))
                    empty_w = max(1, 130 - fill_w)
                    bar_cell = Table([["", ""]], colWidths=[fill_w, empty_w], rowHeights=[6.5])
                    bar_cell.setStyle(TableStyle([
                        ('BACKGROUND', (0, 0), (0, 0), colors.HexColor("#1e3a8a") if is_pred else colors.HexColor("#94a3b8")),
                        ('BACKGROUND', (1, 0), (1, 0), colors.HexColor("#f1f5f9")),
                        ('TOPPADDING', (0, 0), (-1, -1), 0),
                        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
                        ('LEFTPADDING', (0, 0), (-1, -1), 0),
                        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
                    ]))

                    outcome_para = Paragraph(
                        "<font color='#059669'><b>Predicted Class</b></font>" if is_pred else "<font color='#64748b'>Alternative</font>",
                        body_style
                    )

                    prob_rows.append([
                        Paragraph(f"<b>{c_label}</b>" if is_pred else c_label, body_style),
                        Paragraph(f"<b>{score_val:.2f}%</b>" if is_pred else f"{score_val:.2f}%", body_style),
                        bar_cell,
                        outcome_para
                    ])

                prob_table = Table(prob_rows, colWidths=[140, 100, 140, 124])
                prob_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                    ('TOPPADDING', (0, 0), (-1, -1), 3),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                ]))
                elements.append(prob_table)
            elements.append(Spacer(1, 10))

            # =========================================================
            # SECTION 3 — Plain-Language Explanation of Findings
            # =========================================================
            elements.append(Paragraph("2. Plain-Language Explanation of Findings", section_heading_style))

            expl = getattr(analysis, 'scientific_explanation', None)
            if not expl:
                try:
                    from ..database.connection import SessionLocal
                    from .scientific_explanation_service import scientific_explanation_service
                    with SessionLocal() as db_session:
                        expl = scientific_explanation_service.generate_or_get_scientific_explanation(db_session, analysis.id)
                except Exception as ex_err:
                    logger.warning(f"Could not load scientific explanation: {ex_err}")

            h_expl = getattr(expl, "human_explanation", {}) if expl else {}
            pred_narrative = h_expl.get(
                "prediction", 
                f"The VGG16 model classified this axial brain MRI scan as '{pred_class_label}' with a softmax output score of {pred_confidence_pct:.1f}%."
            )
            evidence_narrative = h_expl.get(
                "model_evidence",
                "Grad-CAM and Grad-CAM++ visual heatmaps highlight regional feature activations within the brain parenchyma driving this inference."
            )
            comparison_narrative = h_expl.get(
                "comparison",
                "Grad-CAM captures primary macroscopic gradient clusters, while Grad-CAM++ applies higher-order gradient weights to reveal finer sub-regions."
            )
            limitations_narrative = h_expl.get(
                "limitations",
                "Visual attribution heatmaps indicate features utilized by the neural network; they do not establish pathological margins, histological tumor grade, or certified clinical diagnosis."
            )

            narrative_table_data = [
                [Paragraph("<b>Decision Summary:</b>", body_style), Paragraph(pred_narrative, body_style)],
                [Paragraph("<b>Visual Attribution:</b>", body_style), Paragraph(evidence_narrative, body_style)],
                [Paragraph("<b>Method Convergence:</b>", body_style), Paragraph(comparison_narrative, body_style)],
                [Paragraph("<b>Diagnostic Limits:</b>", body_style), Paragraph(f"<font color='#991b1b'>{limitations_narrative}</font>", body_style)]
            ]
            narrative_table = Table(narrative_table_data, colWidths=[120, 384])
            narrative_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (0, -1), colors.HexColor("#f8fafc")),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('TOPPADDING', (0, 0), (-1, -1), 3.5),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3.5),
            ]))
            elements.append(narrative_table)
            elements.append(Spacer(1, 10))

            # =========================================================
            # SECTIONS 4, 5, 6 — Grad-CAM & Grad-CAM++ Visual Evidence
            # =========================================================
            elements.append(Paragraph("3. Explainable AI Visualizations (Grad-CAM & Grad-CAM++)", section_heading_style))
            elements.append(Paragraph(
                "Attribution heatmaps are computed exclusively for the top predicted class at convolutional layer <font face='Courier'>block5_conv3</font>. "
                "Grad-CAM represents first-order back-propagated gradients, whereas Grad-CAM++ employs second- and third-order positive partial derivatives.",
                body_style
            ))
            elements.append(Spacer(1, 6))

            # Retrieve actual images
            orig_mri_path = analysis.stored_image_path if (analysis.stored_image_path and os.path.exists(analysis.stored_image_path)) else None
            gcam_img_path = self._find_image_path(analysis, "gradcam", "overlay")
            gcam_pp_img_path = self._find_image_path(analysis, "gradcam_plusplus", "overlay")

            # 3-Column Display: Original MRI | Grad-CAM Overlay | Grad-CAM++ Overlay
            img_cells = []
            captions = []

            # Original
            if orig_mri_path:
                img_cells.append(RLImage(orig_mri_path, width=155, height=155))
                captions.append(Paragraph("<b>(a) Input MRI Scan</b><br/><font size='7' color='#64748b'>Preprocessed 224x224</font>", caption_style))
            else:
                img_cells.append(Paragraph("<i>Original MRI scan file unavailable</i>", caption_style))
                captions.append(Paragraph("<b>(a) Input MRI Scan</b>", caption_style))

            # Grad-CAM
            if gcam_img_path:
                img_cells.append(RLImage(gcam_img_path, width=155, height=155))
                captions.append(Paragraph(f"<b>(b) Grad-CAM Overlay</b><br/><font size='7' color='#64748b'>Target: {pred_class_label}</font>", caption_style))
            else:
                img_cells.append(Paragraph("<i>Grad-CAM visualization unavailable for this analysis</i>", caption_style))
                captions.append(Paragraph("<b>(b) Grad-CAM Overlay</b>", caption_style))

            # Grad-CAM++
            if gcam_pp_img_path:
                img_cells.append(RLImage(gcam_pp_img_path, width=155, height=155))
                captions.append(Paragraph(f"<b>(c) Grad-CAM++ Overlay</b><br/><font size='7' color='#64748b'>Higher-order gradient weighting</font>", caption_style))
            else:
                img_cells.append(Paragraph("<i>Grad-CAM++ visualization unavailable for this analysis</i>", caption_style))
                captions.append(Paragraph("<b>(c) Grad-CAM++ Overlay</b>", caption_style))

            comparison_table = Table([img_cells, captions], colWidths=[168, 168, 168])
            comparison_table.setStyle(TableStyle([
                ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 2),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
            ]))
            elements.append(KeepTogether([comparison_table]))
            elements.append(Spacer(1, 8))

            # Method Comparison Note
            elements.append(Paragraph(
                "<b>Inter-Method Differentiation:</b> Grad-CAM provides a coarse macroscopic heatmap identifying the primary receptive zone. "
                "Grad-CAM++ weights pixel contributions with higher-order partial derivatives, resolving multiple lesion foci and reducing background bleed. "
                "Visual agreement between both methods suggests algorithmic stability, but does not substitute for histopathological verification.",
                callout_style
            ))
            elements.append(Spacer(1, 10))

            # =========================================================
            # SECTION 7 — Reliability and Audit Summary
            # =========================================================
            elements.append(Paragraph("4. Algorithmic Reliability & Robustness Audits", section_heading_style))
            elements.append(Paragraph(
                "Evaluates explanation faithfulness, perturbation stability, inter-method consistency, and shortcut-learning susceptibility without synthetic scores.",
                body_style
            ))
            elements.append(Spacer(1, 5))

            if analysis.reliability_results:
                rel_rows = [
                    [
                        Paragraph("<b>Audit Suite</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white)),
                        Paragraph("<b>Execution Status</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white)),
                        Paragraph("<b>Quantitative Score</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white)),
                        Paragraph("<b>Interpretation & Coverage</b>", ParagraphStyle('TH', parent=body_style, textColor=colors.white))
                    ]
                ]
                for r in analysis.reliability_results:
                    # Clean display of metric name
                    m_name = r.metric_name.replace("_sensitivity", "").replace("_", " ").title()
                    status_lbl = (r.status or "completed").upper()
                    
                    if r.score is not None:
                        if r.metric_name in ["shortcut", "shortcut_sensitivity"]:
                            score_disp = f"{r.score:.0f}% Pass Rate"
                        elif r.metric_name == "faithfulness":
                            score_disp = f"{r.score * 100:.1f}% Drop"
                        else:
                            score_disp = f"{r.score:.3f}"
                    else:
                        score_disp = "N/A"

                    interp_text = r.interpretation or (r.error_message if r.status == "failed" else "Audit completed.")
                    rel_rows.append([
                        Paragraph(f"<b>{m_name}</b>", body_style),
                        Paragraph(status_lbl, body_style),
                        Paragraph(f"<b>{score_disp}</b>", body_style),
                        Paragraph(interp_text, body_style)
                    ])

                rel_table = Table(rel_rows, colWidths=[100, 85, 85, 234])
                rel_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e3a8a")),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                    ('TOPPADDING', (0, 0), (-1, -1), 3),
                    ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
                ]))
                elements.append(rel_table)
            else:
                elements.append(Paragraph("<i>Reliability audit metrics were not computed for this record.</i>", body_style))
            elements.append(Spacer(1, 10))

            # =========================================================
            # SECTION 8 — Limitations and Responsible Academic Use
            # =========================================================
            elements.append(Paragraph("5. Ethical, Clinical & Methodological Limitations", section_heading_style))
            disclaimer_text = (
                "<b>1. Experimental Research Prototype:</b> NeuroXAI is developed strictly for academic investigation and algorithmic transparency research. "
                "This system is not certified, cleared, or approved by the CDSCO, US-FDA, or EMA as a diagnostic medical device.<br/>"
                "<b>2. Heatmap Interpretation Constraints:</b> Grad-CAM and Grad-CAM++ display model feature attribution (where the VGG16 network placed numerical attention). "
                "Attribution maps must never be conflated with confirmed radiological boundaries, microscopic margins, tumor invasiveness, or histological grade.<br/>"
                "<b>3. Output Calibration:</b> Model output softmax scores may be uncalibrated and reflect classification confidence rather than true biological probability.<br/>"
                "<b>4. Mandatory Clinical Governance:</b> Final clinical assessment requires qualified medical professionals with full patient clinical history, multimodal imaging, and histopathology."
            )
            disclaimer_box = Table([[Paragraph(disclaimer_text, disclaimer_style)]], colWidths=[504])
            disclaimer_box.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#fff1f2")),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#fecdd3")),
                ('TOPPADDING', (0, 0), (-1, -1), 5),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
                ('LEFTPADDING', (0, 0), (-1, -1), 8),
                ('RIGHTPADDING', (0, 0), (-1, -1), 8),
            ]))
            elements.append(disclaimer_box)
            elements.append(Spacer(1, 10))

            # =========================================================
            # SECTION 9 — Final Metadata & Provenance Audit
            # =========================================================
            elements.append(Paragraph("6. Provenance & Reproducibility Sign-off", section_heading_style))
            prov_data = [
                [
                    Paragraph("<b>Record ID:</b>", body_style), 
                    Paragraph(f"<font face='Courier' size='7'>{analysis.id}</font>", body_style),
                    Paragraph("<b>Model Architecture:</b>", body_style), 
                    Paragraph(f"{analysis.model_name} (Keras / TensorFlow)", body_style)
                ],
                [
                    Paragraph("<b>Report Generated:</b>", body_style), 
                    Paragraph(report_generated_ist, body_style),
                    Paragraph("<b>Analysis Creation:</b>", body_style), 
                    Paragraph(analysis_created_ist, body_style)
                ],
                [
                    Paragraph("<b>Active XAI Methods:</b>", body_style), 
                    Paragraph("Grad-CAM, Grad-CAM++", body_style),
                    Paragraph("<b>Software Environment:</b>", body_style), 
                    Paragraph("NeuroXAI v2.0 • Python 3.11 • ReportLab", body_style)
                ]
            ]
            prov_table = Table(prov_data, colWidths=[120, 142, 110, 132])
            prov_table.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#f8fafc")),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('TOPPADDING', (0, 0), (-1, -1), 3),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
            ]))
            elements.append(prov_table)

            doc.build(elements, canvasmaker=NumberedCanvas)
            logger.info(f"PDF report generated successfully at {output_path}")
            return output_path

        except Exception as e:
            logger.error(f"Error generating PDF report: {e}", exc_info=True)
            return None

report_generator = ReportGenerator()
