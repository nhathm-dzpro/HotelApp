import axios from 'axios';
import {
  AdminBookingItem,
  AdminCreateUserRequest,
  AdminDashboardResponse,
  AdminHotelItem,
  AdminHotelRequest,
  AdminPaymentConfigRequest,
  AdminPendingPaymentsResponse,
  AdminReviewItem,
  AdminRoomRequest,
  AdminUpdateBookingStatusRequest,
  AdminUpdateUserRequest,
  AdminUserItem,
  ApiResponse,
  PaginatedResponse,
  PaymentConfigDTO,
  Room,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export function getApiErrorMessage(error: unknown, fallback = 'Đã xảy ra lỗi'): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export const adminService = {
  async getDashboard(): Promise<AdminDashboardResponse> {
    const res = await apiClient.get<ApiResponse<AdminDashboardResponse>>('/admin/dashboard');
    return res.data.data!;
  },

  // Bookings
  async getBookings(params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<AdminBookingItem>> {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<AdminBookingItem>>>(
      '/admin/bookings',
      { params },
    );
    return res.data.data!;
  },

  async updateBookingStatus(
    bookingId: number,
    payload: AdminUpdateBookingStatusRequest,
  ): Promise<AdminBookingItem> {
    const res = await apiClient.patch<ApiResponse<AdminBookingItem>>(
      `/admin/bookings/${bookingId}/status`,
      payload,
    );
    return res.data.data!;
  },

  async getPendingPayments(): Promise<AdminPendingPaymentsResponse> {
    const res = await apiClient.get<ApiResponse<AdminPendingPaymentsResponse>>(
      '/admin/bookings/pending-payments',
    );
    return res.data.data ?? { count: 0, items: [] };
  },

  async approveBooking(bookingId: number): Promise<AdminBookingItem> {
    const res = await apiClient.patch<ApiResponse<AdminBookingItem>>(
      `/admin/bookings/${bookingId}/approve`,
    );
    return res.data.data!;
  },

  async confirmBookingPayment(bookingId: number): Promise<AdminBookingItem> {
    const res = await apiClient.patch<ApiResponse<AdminBookingItem>>(
      `/admin/bookings/${bookingId}/confirm-payment`,
    );
    return res.data.data!;
  },

  // Payment Config (VietQR)
  async getPaymentConfig(): Promise<PaymentConfigDTO> {
    const res = await apiClient.get<ApiResponse<PaymentConfigDTO>>('/admin/payment-config');
    return res.data.data!;
  },

  async savePaymentConfig(payload: AdminPaymentConfigRequest): Promise<PaymentConfigDTO> {
    const res = await apiClient.put<ApiResponse<PaymentConfigDTO>>(
      '/admin/payment-config',
      payload,
    );
    return res.data.data!;
  },

  // Hotels & Rooms
  async getHotels(params?: {
    search?: string;
    city?: string;
    minRating?: number;
  }): Promise<AdminHotelItem[]> {
    const res = await apiClient.get<ApiResponse<AdminHotelItem[]>>('/admin/hotels', { params });
    return res.data.data ?? [];
  },

  async createHotel(payload: AdminHotelRequest): Promise<AdminHotelItem> {
    const res = await apiClient.post<ApiResponse<AdminHotelItem>>('/admin/hotels', payload);
    return res.data.data!;
  },

  async updateHotel(hotelId: number, payload: AdminHotelRequest): Promise<AdminHotelItem> {
    const res = await apiClient.put<ApiResponse<AdminHotelItem>>(
      `/admin/hotels/${hotelId}`,
      payload,
    );
    return res.data.data!;
  },

  async deleteHotel(hotelId: number): Promise<void> {
    await apiClient.delete(`/admin/hotels/${hotelId}`);
  },

  async createRoom(hotelId: number, payload: AdminRoomRequest): Promise<Room> {
    const res = await apiClient.post<ApiResponse<Room>>(
      `/admin/hotels/${hotelId}/rooms`,
      payload,
    );
    return res.data.data!;
  },

  async updateRoom(roomId: number, payload: AdminRoomRequest): Promise<Room> {
    const res = await apiClient.put<ApiResponse<Room>>(`/admin/rooms/${roomId}`, payload);
    return res.data.data!;
  },

  async deleteRoom(roomId: number): Promise<void> {
    await apiClient.delete(`/admin/rooms/${roomId}`);
  },

  // Users
  async getUsers(params?: { role?: string; search?: string }): Promise<AdminUserItem[]> {
    const res = await apiClient.get<ApiResponse<AdminUserItem[]>>('/admin/users', { params });
    return res.data.data ?? [];
  },

  async createUser(payload: AdminCreateUserRequest): Promise<AdminUserItem> {
    const res = await apiClient.post<ApiResponse<AdminUserItem>>('/admin/users', payload);
    return res.data.data!;
  },

  async updateUser(userId: number, payload: AdminUpdateUserRequest): Promise<AdminUserItem> {
    const res = await apiClient.patch<ApiResponse<AdminUserItem>>(
      `/admin/users/${userId}`,
      payload,
    );
    return res.data.data!;
  },

  async deleteUser(userId: number): Promise<void> {
    await apiClient.delete(`/admin/users/${userId}`);
  },

  // Reviews
  async getReviews(params?: {
    rating?: number;
    hotelId?: number;
    search?: string;
  }): Promise<AdminReviewItem[]> {
    const res = await apiClient.get<ApiResponse<AdminReviewItem[]>>('/admin/reviews', { params });
    return res.data.data ?? [];
  },

  async deleteReview(reviewId: number): Promise<void> {
    await apiClient.delete(`/admin/reviews/${reviewId}`);
  },
};
