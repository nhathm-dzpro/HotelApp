import { ApiResponse } from '@hotel-booking/shared';
import { apiClient } from './api';

export interface HealthData {
  status: string;
  database: string;
  timestamp: string;
}

export const healthService = {
  async checkHealth(): Promise<HealthData> {
    const res = await apiClient.get<ApiResponse<HealthData>>('/health');
    if (!res.data.success || !res.data.data) {
      throw new Error(res.data.message || 'Backend không phản hồi hợp lệ');
    }
    return res.data.data;
  },
};
