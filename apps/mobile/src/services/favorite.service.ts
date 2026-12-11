import { ApiResponse, FavoriteToggleResponse, Hotel } from '@hotel-booking/shared';
import { apiClient } from './api';

export const favoriteService = {
  async getFavorites(): Promise<Hotel[]> {
    const res = await apiClient.get<ApiResponse<Hotel[]>>('/favorites');
    return res.data.data ?? [];
  },

  async toggleFavorite(hotelId: number): Promise<FavoriteToggleResponse> {
    const res = await apiClient.post<ApiResponse<FavoriteToggleResponse>>(
      `/favorites/${hotelId}/toggle`,
    );
    return res.data.data!;
  },
};
