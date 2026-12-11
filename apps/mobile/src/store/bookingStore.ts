import axios from 'axios';
import { create } from 'zustand';
import {
  ApiResponse,
  BookingResponse,
  CreateBookingRequest,
  CreateReviewRequest,
} from '@hotel-booking/shared';
import { bookingService } from '../services/booking.service';
import { reviewService } from '../services/review.service';

export class BookingApiError extends Error {
  public readonly statusCode?: number;

  constructor(message: string, statusCode?: number) {
    super(message);
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

function toBookingApiError(error: unknown, fallback: string): BookingApiError {
  if (axios.isAxiosError<ApiResponse>(error)) {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message || fallback;
    return new BookingApiError(message, status);
  }
  if (error instanceof Error) {
    return new BookingApiError(error.message);
  }
  return new BookingApiError(fallback);
}

interface BookingState {
  bookings: BookingResponse[];
  isLoading: boolean;
  isSubmittingReview: boolean;
  fetchBookings: (status?: string) => Promise<void>;
  createBooking: (input: CreateBookingRequest) => Promise<BookingResponse>;
  cancelBooking: (id: number) => Promise<BookingResponse>;
  submitReview: (input: CreateReviewRequest) => Promise<void>;
}

export const useBookingStore = create<BookingState>((set) => ({
  bookings: [],
  isLoading: false,
  isSubmittingReview: false,

  fetchBookings: async (status?: string) => {
    set({ isLoading: true });
    try {
      const bookings = await bookingService.getMyBookings(status);
      set({ bookings, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw toBookingApiError(error, 'Không thể tải danh sách đặt phòng');
    }
  },

  createBooking: async (input) => {
    set({ isLoading: true });
    try {
      const booking = await bookingService.createBooking(input);
      set((state) => ({
        bookings: [booking, ...state.bookings],
        isLoading: false,
      }));
      return booking;
    } catch (error) {
      set({ isLoading: false });
      throw toBookingApiError(error, 'Đặt phòng thất bại');
    }
  },

  cancelBooking: async (id) => {
    try {
      const updated = await bookingService.cancelBooking(id);
      set((state) => ({
        bookings: state.bookings.map((b) => (b.id === id ? updated : b)),
      }));
      return updated;
    } catch (error) {
      throw toBookingApiError(error, 'Hủy đặt phòng thất bại');
    }
  },

  submitReview: async (input) => {
    set({ isSubmittingReview: true });
    try {
      await reviewService.createReview(input);
      set((state) => ({
        bookings: state.bookings.map((b) =>
          b.hotelId === input.hotelId ? { ...b, hasReview: true } : b,
        ),
        isSubmittingReview: false,
      }));
    } catch (error) {
      set({ isSubmittingReview: false });
      throw toBookingApiError(error, 'Gửi đánh giá thất bại');
    }
  },
}));
