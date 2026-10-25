export interface ClassProbability {
  class_name: string;
  probability: number;
}

export interface XAIResult {
  id: number;
  analysis_id: string;
  method_name: string;
  status: string;
  heatmap_url?: string;
  colored_heatmap_url?: string;
  overlay_url?: string;
  visualization_url?: string;
  processing_time_seconds?: number;
  parameters?: Record<string, any>;
  error_message?: string;
}

export interface ReliabilityResult {
  id: number;
  analysis_id: string;
  metric_name: string;
  status: string;
  score?: number;
  metrics_data?: Record<string, any>;
  interpretation?: string;
  error_message?: string;
}

export interface Report {
  id: number;
  analysis_id: string;
  pdf_path: string;
  created_at: string;
  status: string;
  file_size_bytes?: number;
}

export interface MedicalReferenceItem {
  source_name: string;
  title: string;
  url: string;
  organization: string;
  publication_or_review_date?: string;
  key_claim: string;
  relevance_to_class: string;
  access_date?: string;
}

export interface AnatomicalContextData {
  class_name: string;
  organ_tissue_origin: string;
  typical_distribution: string;
  axial_relationship: string;
  radiological_considerations: string;
  verified_references: MedicalReferenceItem[];
  clinical_caution: string;
}

export interface SpatialMetrics {
  iou?: number;
  dice_coefficient?: number;
  heatmap_mass_in_lesion?: number;
  centroid_distance_pixels?: number;
  mask_source?: string;
  mask_provenance?: string;
}

export interface AnatomicalComparisonData {
  status: 'potential_consistency' | 'possible_mismatch' | 'insufficient_evidence';
  status_label: string;
  comparison_mode: 'mode_1_annotation_supported' | 'mode_2_no_annotation';
  annotation_available: boolean;
  metrics?: SpatialMetrics;
  comparison_rationale: string;
  limitations: string[];
}

export interface MethodObservation {
  method_name: string;
  available: boolean;
  prominent_quadrant?: string;
  centroid_coordinates?: [number, number];
  concentration_type?: 'concentrated' | 'moderately_concentrated' | 'diffuse';
  energy_concentration_ratio?: number;
  background_attention_ratio?: number;
  high_activation_area_pct?: number;
  summary: string;
}

export interface XAIObservations {
  gradcam?: MethodObservation;
  gradcam_plus_plus?: MethodObservation;
  shap?: MethodObservation;
  lime?: MethodObservation;
  inter_method_agreement: string;
  border_background_attention: string;
}

export interface ReliabilitySummaryData {
  faithfulness?: Record<string, any>;
  stability?: Record<string, any>;
  consistency?: Record<string, any>;
  shortcut_sensitivity?: Record<string, any>;
  overall_confidence_verdict: string;
}

export interface HumanExplanationData {
  prediction: string;
  model_evidence: string;
  medical_context: string;
  comparison: string;
  reliability: string;
  limitations: string;
}

export interface EvidenceTableRow {
  observation: string;
  evidence_source: string;
  actual_result: string;
  interpretation: string;
  limitations: string;
}

export interface ScientificExplanation {
  id?: number;
  analysis_id: string;
  created_at: string;
  status: string;
  model_name: string;
  model_version?: string;
  predicted_class: string;
  predicted_probability: number;
  top_margin: number;
  class_probabilities: Record<string, number>;
  xai_observations: XAIObservations;
  anatomical_context: AnatomicalContextData;
  anatomical_comparison: AnatomicalComparisonData;
  reliability_summary: ReliabilitySummaryData;
  human_explanation: HumanExplanationData;
  evidence_table: EvidenceTableRow[];
  metadata_info?: Record<string, any>;
  error_message?: string;
}

export interface Analysis {
  id: string;
  original_filename: string;
  original_image_url?: string;
  created_at: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  model_name: string;
  model_version: string;
  predicted_class?: string;
  predicted_index?: number;
  confidence?: number;
  error_message?: string;
  probabilities: ClassProbability[];
  xai_results: XAIResult[];
  reliability_results: ReliabilityResult[];
  report?: Report;
  scientific_explanation?: ScientificExplanation;
}

export interface AnalysisSummary {
  id: string;
  original_filename: string;
  created_at: string;
  status: string;
  predicted_class?: string;
  confidence?: number;
  has_report: boolean;
  has_xai: boolean;
  has_reliability: boolean;
  has_scientific_explanation?: boolean;
}

export interface HistoryResponse {
  total_count: number;
  completed_count: number;
  failed_count: number;
  latest_date?: string;
  analyses: AnalysisSummary[];
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  environment: string;
}

export interface ModelHealthResponse {
  status: string;
  model_name: string;
  is_ready: boolean;
  metadata?: Record<string, any>;
  error_message?: string;
}

export interface DatabaseHealthResponse {
  status: string;
  connected: boolean;
  error_message?: string;
}

export type Theme = 'light' | 'dark' | 'system';
