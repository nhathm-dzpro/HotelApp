import { ApiResponse, BookingResponse, CreateBookingRequest } from '@hotel-booking/shared';
import { apiClient } from './api';

export const bookingService = {
  async getMyBookings(status?: string): Promise<BookingResponse[]> {
    const res = await apiClient.get<ApiResponse<BookingResponse[]>>('/bookings/me', {
      params: status ? { status } : undefined,
    });
    return res.data.data ?? [];
  },

  async createBooking(payload: CreateBookingRequest): Promise<BookingResponse> {
    const res = await apiClient.post<ApiResponse<BookingResponse>>('/bookings', payload);
    return res.data.data!;
  },

  async cancelBooking(id: number): Promise<BookingResponse> {
    const res = await apiClient.patch<ApiResponse<BookingResponse>>(`/bookings/${id}/cancel`);
    return res.data.data!;
  },
};
