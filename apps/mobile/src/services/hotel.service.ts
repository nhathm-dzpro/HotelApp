import {
  ApiResponse,
  Destination,
  Hotel,
  HotelDetail,
  HotelSearchParams,
  PaginatedResponse,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export const hotelService = {
  async getHotels(params?: HotelSearchParams): Promise<PaginatedResponse<Hotel>> {
    const res = await apiClient.get<ApiResponse<PaginatedResponse<Hotel>>>('/hotels', { params });
    return res.data.data!;
  },

  async getHotelDetail(id: number): Promise<HotelDetail> {
    const res = await apiClient.get<ApiResponse<HotelDetail>>(`/hotels/${id}`);
    return res.data.data!;
  },

  async getDestinations(): Promise<Destination[]> {
    const res = await apiClient.get<ApiResponse<Destination[]>>('/destinations');
    return res.data.data ?? [];
  },
};
