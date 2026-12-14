import { BookingType } from '../constants/bookingStatus';
import { Room } from './room.types';

export interface Destination {
  city: string;
  imageUrl: string;
  hotelCount: number;
}

export interface Hotel {
  id: number;
  name: string;
  city: string;
  address: string;
  description?: string | null;
  rating: number;
  reviewCount: number;
  thumbnailUrl?: string | null;
  minPrice?: number;
  pricePerNightFrom?: number;
  supportsHourly: boolean;
  minHourlyPrice?: number | null;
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
  images: string[];
  amenities: string[];
  rooms: Room[];
  reviews: HotelReview[];
}

export interface HotelSearchParams {
  keyword?: string;
  search?: string;
  city?: string;
  bookingType?: BookingType;
  minRating?: number;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'rating' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}
