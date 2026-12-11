import { BookingStatus, PaymentStatus } from '../constants/bookingStatus';

export interface Payment {
  id: number;
  bookingId: number;
  amount: number;
  paymentMethod: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface Booking {
  id: number;
  userId: number;
  roomId: number;
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  totalPrice: number;
  status: BookingStatus;
  createdAt: string;
  hotelId?: number;
  hotelName?: string;
  hotelThumbnail?: string | null;
  roomType?: string;
  payment?: Payment | null;
}
