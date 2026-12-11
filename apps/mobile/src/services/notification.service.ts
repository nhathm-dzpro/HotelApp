import { ApiResponse, NotificationListResponse } from '@hotel-booking/shared';
import { apiClient } from './api';

export const notificationService = {
  async getNotifications(): Promise<NotificationListResponse> {
    const res = await apiClient.get<ApiResponse<NotificationListResponse>>('/notifications');
    return res.data.data ?? { items: [], unreadCount: 0 };
  },

  async markAllRead(): Promise<void> {
    await apiClient.patch('/notifications/read-all');
  },
};
