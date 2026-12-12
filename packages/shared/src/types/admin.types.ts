import { BookingStatus, PaymentStatus } from '../constants/bookingStatus';

export interface DashboardMonthlyStat {
  month: string;
  label: string;
  revenue: number;
  bookings: number;
}

export interface AdminRecentBooking {
  id: number;
  bookingCode: string;
  customerName: string;
  customerEmail: string;
  hotelName: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  status: BookingStatus;
  paymentStatus?: PaymentStatus | null;
  createdAt: string;
}

export interface AdminDashboardResponse {
  summary: {
    totalRevenue: number;
    totalBookings: number;
    totalHotels: number;
    totalCustomers: number;
  };
  monthlyStats: DashboardMonthlyStat[];
  recentBookings: AdminRecentBooking[];
}
