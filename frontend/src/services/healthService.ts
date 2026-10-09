import apiClient from './apiClient';
import type { HealthResponse, ModelHealthResponse, DatabaseHealthResponse } from '../types';

export const healthService = {
  async checkHealth(): Promise<HealthResponse> {
    const response = await apiClient.get<HealthResponse>('/api/v1/health');
    return response.data;
  },

  async checkModelHealth(): Promise<ModelHealthResponse> {
    const response = await apiClient.get<ModelHealthResponse>('/api/v1/health/model');
    return response.data;
  },

  async checkDatabaseHealth(): Promise<DatabaseHealthResponse> {
    const response = await apiClient.get<DatabaseHealthResponse>('/api/v1/health/database');
    return response.data;
  },
};
