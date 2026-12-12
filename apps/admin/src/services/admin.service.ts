import { AdminDashboardResponse, ApiResponse } from '@hotel-booking/shared';
import { apiClient } from './api';

export const adminService = {
  async getDashboard(): Promise<AdminDashboardResponse> {
    const res = await apiClient.get<ApiResponse<AdminDashboardResponse>>('/admin/dashboard');
    return res.data.data!;
  },
};
