import { BookingStatus } from '../constants/bookingStatus';

export interface Booking {
  id: number;
  userId: number;
  hotelId: number;
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
  guests: number;
  totalPrice: number;
  status: BookingStatus;
  specialRequests?: string | null;
  hotelName?: string;
  hotelThumbnail?: string;
  roomName?: string;
  createdAt: string;
  updatedAt: string;
}
