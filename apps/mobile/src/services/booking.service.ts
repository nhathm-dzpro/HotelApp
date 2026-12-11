import { ApiResponse, Booking, CreateBookingInput } from '@hotel-booking/shared';
import { apiClient } from './api';

export const bookingService = {
  async getMyBookings(): Promise<Booking[]> {
    const res = await apiClient.get<ApiResponse<Booking[]>>('/bookings');
    return res.data.data ?? [];
  },

  async createBooking(payload: CreateBookingInput): Promise<Booking> {
    const res = await apiClient.post<ApiResponse<Booking>>('/bookings', payload);
    return res.data.data!;
  },

  async cancelBooking(id: number): Promise<Booking> {
    const res = await apiClient.patch<ApiResponse<Booking>>(`/bookings/${id}/cancel`);
    return res.data.data!;
  },
};
