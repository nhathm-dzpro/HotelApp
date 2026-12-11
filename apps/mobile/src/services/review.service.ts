import { ApiResponse, CreateReviewRequest, HotelReview } from '@hotel-booking/shared';
import { apiClient } from './api';

export interface CreateReviewResponse {
  review: HotelReview;
  hotelRating: number;
  reviewCount: number;
}

export const reviewService = {
  async createReview(payload: CreateReviewRequest): Promise<CreateReviewResponse> {
    const res = await apiClient.post<ApiResponse<CreateReviewResponse>>('/reviews', payload);
    return res.data.data!;
  },
};
