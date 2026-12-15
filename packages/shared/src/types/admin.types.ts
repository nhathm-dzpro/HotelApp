import { BookingStatus, PaymentStatus } from '../constants/bookingStatus';
import { UserRole } from '../constants/roles';
import { Room } from './room.types';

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

export interface AdminBookingItem extends AdminRecentBooking {
  guestsCount: number;
  hotelId: number;
  roomId: number;
  paymentProvider?: string | null;
}

export interface AdminHotelItem {
  id: number;
  name: string;
  city: string;
  address: string;
  description?: string | null;
  rating: number;
  thumbnailUrl?: string | null;
  roomsCount: number;
  reviewsCount: number;
  minPrice?: number;
  rooms: Room[];
  createdAt: string;
}

export interface AdminUserItem {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  bookingsCount: number;
  createdAt: string;
}

export interface AdminReviewItem {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  hotelId: number;
  hotelName: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
}

export interface PaymentConfigDTO {
  id: number;
  bankId: string;
  accountNumber: string;
  accountName: string;
  isConfigured: boolean;
  updatedAt?: string | null;
}

export interface AdminPendingPaymentsResponse {
  count: number;
  items: AdminBookingItem[];
}
