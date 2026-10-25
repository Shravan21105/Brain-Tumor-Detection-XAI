import apiClient from './apiClient';
import type { 
  Analysis, 
  HistoryResponse, 
  Report, 
  XAIResult, 
  ScientificExplanation, 
  AnatomicalContextData 
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const analysisService = {
  async createAnalysis(file: File): Promise<Analysis> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<Analysis>('/api/v1/analysis', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  async getAnalysis(analysisId: string): Promise<Analysis> {
    const response = await apiClient.get<Analysis>(`/api/v1/analysis/${analysisId}`);
    return response.data;
  },

  async deleteAnalysis(analysisId: string): Promise<void> {
    await apiClient.delete(`/api/v1/analysis/${analysisId}`);
  },

  async generateXAI(analysisId: string, targetClassIdx?: number): Promise<Analysis> {
    const url = targetClassIdx !== undefined 
      ? `/api/v1/analysis/${analysisId}/xai?target_class_idx=${targetClassIdx}`
      : `/api/v1/analysis/${analysisId}/xai`;
    const response = await apiClient.post<Analysis>(url);
    return response.data;
  },

  async generateMethodXAI(analysisId: string, method: string, targetClassIdx?: number): Promise<XAIResult> {
    const url = targetClassIdx !== undefined
      ? `/api/v1/analysis/${analysisId}/explanations/${method}?target_class_idx=${targetClassIdx}`
      : `/api/v1/analysis/${analysisId}/explanations/${method}`;
    const response = await apiClient.post<XAIResult>(url);
    return response.data;
  },

  async generateReliability(analysisId: string, metric?: string, method?: string): Promise<Analysis> {
    let url = metric 
      ? `/api/v1/analysis/${analysisId}/reliability/${metric}`
      : `/api/v1/analysis/${analysisId}/reliability`;
    if (method) {
      url += `?method=${encodeURIComponent(method)}`;
    }
    const response = await apiClient.post<Analysis>(url);
    return response.data;
  },

  async getStatus(analysisId: string): Promise<any> {
    const response = await apiClient.get(`/api/v1/analysis/${analysisId}/status`);
    return response.data;
  },

  async generateReport(analysisId: string): Promise<Report> {
    const response = await apiClient.post<Report>(`/api/v1/reports/${analysisId}/generate`);
    return response.data;
  },

  getReportDownloadUrl(analysisId: string): string {
    return `${API_BASE_URL}/api/v1/reports/${analysisId}/download`;
  },

  resolveImageUrl(url?: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
  },

  async getHistory(skip: number = 0, limit: number = 100): Promise<HistoryResponse> {
    const response = await apiClient.get<HistoryResponse>('/api/v1/history', {
      params: { skip, limit },
    });
    return response.data;
  },

  async getScientificExplanation(analysisId: string, targetClassIdx?: number): Promise<ScientificExplanation> {
    const url = targetClassIdx !== undefined
      ? `/api/v1/analysis/${analysisId}/scientific-explanation?target_class_idx=${targetClassIdx}`
      : `/api/v1/analysis/${analysisId}/scientific-explanation`;
    const response = await apiClient.get<ScientificExplanation>(url);
    return response.data;
  },

  async refreshScientificExplanation(analysisId: string, targetClassIdx?: number): Promise<ScientificExplanation> {
    const url = targetClassIdx !== undefined
      ? `/api/v1/analysis/${analysisId}/scientific-explanation/refresh?target_class_idx=${targetClassIdx}`
      : `/api/v1/analysis/${analysisId}/scientific-explanation/refresh`;
    const response = await apiClient.post<ScientificExplanation>(url);
    return response.data;
  },

  async getMedicalReferences(className: string, query?: string): Promise<AnatomicalContextData> {
    const url = query
      ? `/api/v1/medical-references/${encodeURIComponent(className)}?query=${encodeURIComponent(query)}`
      : `/api/v1/medical-references/${encodeURIComponent(className)}`;
    const response = await apiClient.get<AnatomicalContextData>(url);
    return response.data;
  },

  async performAnatomicalComparison(
    analysisId: string, 
    payload: {
      annotation_name?: string;
      annotation_mask_base64?: string;
      bounding_box?: number[];
      provenance?: string;
    }
  ): Promise<ScientificExplanation> {
    const response = await apiClient.post<ScientificExplanation>(
      `/api/v1/analysis/${analysisId}/anatomical-comparison`,
      payload
    );
    return response.data;
  },
};

export default analysisService;
