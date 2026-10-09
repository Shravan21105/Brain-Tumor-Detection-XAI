export interface ClassProbability {
  class_name: string;
  probability: number;
}

export interface XAIResult {
  id: number;
  analysis_id: string;
  method_name: string;
  status: string;
  heatmap_path?: string;
  overlay_path?: string;
  visualization_path?: string;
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

export interface Analysis {
  id: string;
  original_filename: string;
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
