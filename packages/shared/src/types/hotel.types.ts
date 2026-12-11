import { Room } from './room.types';

export interface Hotel {
  id: number;
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  starRating: number;
  averageRating: number;
  reviewCount: number;
  pricePerNightFrom: number;
  thumbnailUrl: string;
  images: string[];
  amenities: string[];
  createdAt: string;
  updatedAt: string;
}

export interface HotelDetail extends Hotel {
  rooms: Room[];
}

export interface HotelSearchParams {
  search?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  starRating?: number;
  page?: number;
  limit?: number;
}
