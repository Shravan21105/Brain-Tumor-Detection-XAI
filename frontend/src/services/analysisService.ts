import apiClient from './apiClient';
import type { Analysis, HistoryResponse, Report } from '../types';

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

  async generateXAI(analysisId: string): Promise<Analysis> {
    const response = await apiClient.post<Analysis>(`/api/v1/analysis/${analysisId}/xai`);
    return response.data;
  },

  async generateReliability(analysisId: string): Promise<Analysis> {
    const response = await apiClient.post<Analysis>(`/api/v1/analysis/${analysisId}/reliability`);
    return response.data;
  },

  async generateReport(analysisId: string): Promise<Report> {
    const response = await apiClient.post<Report>(`/api/v1/reports/${analysisId}/generate`);
    return response.data;
  },

  getReportDownloadUrl(analysisId: string): string {
    return `${API_BASE_URL}/api/v1/reports/${analysisId}/download`;
  },

  async getHistory(skip: number = 0, limit: number = 100): Promise<HistoryResponse> {
    const response = await apiClient.get<HistoryResponse>('/api/v1/history', {
      params: { skip, limit },
    });
    return response.data;
  },
};
