import { create } from 'zustand';
import { Booking, CreateBookingInput } from '@hotel-booking/shared';
import { bookingService } from '../services/booking.service';

interface BookingState {
  bookings: Booking[];
  isLoading: boolean;
  fetchBookings: () => Promise<void>;
  createBooking: (input: CreateBookingInput) => Promise<Booking>;
  cancelBooking: (id: number) => Promise<void>;
}

export const useBookingStore = create<BookingState>((set) => ({
  bookings: [],
  isLoading: false,

  fetchBookings: async () => {
    set({ isLoading: true });
    try {
      const bookings = await bookingService.getMyBookings();
      set({ bookings, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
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
      throw error;
    }
  },

  cancelBooking: async (id) => {
    const updated = await bookingService.cancelBooking(id);
    set((state) => ({
      bookings: state.bookings.map((b) => (b.id === id ? updated : b)),
    }));
  },
}));
