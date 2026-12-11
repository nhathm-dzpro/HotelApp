import { Room } from './room.types';

export interface Hotel {
  id: number;
  name: string;
  city: string;
  address: string;
  description?: string | null;
  rating: number;
  thumbnailUrl?: string | null;
  pricePerNightFrom?: number;
  createdAt: string;
}

export interface HotelReview {
  id: number;
  userId: number;
  hotelId: number;
  rating: number;
  comment?: string | null;
  userName?: string;
  createdAt: string;
}

export interface HotelDetail extends Hotel {
  rooms: Room[];
  reviews: HotelReview[];
}

export interface HotelSearchParams {
  search?: string;
  city?: string;
  minRating?: number;
  page?: number;
  limit?: number;
}
