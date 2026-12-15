import { BookingStatus, BookingType, PaymentStatus, RefundStatus } from '../constants/bookingStatus';

export interface PaymentAttempt {
  id: number;
  paymentId: number;
  attemptNumber: number;
  providerReference?: string | null;
  status: string;
  failureCode?: string | null;
  failureMessage?: string | null;
  startedAt: string;
  completedAt?: string | null;
}

export interface Refund {
  id: number;
  paymentId: number;
  providerRefundId?: string | null;
  amount: number;
  currency: string;
  status: RefundStatus;
  reason?: string | null;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: number;
  bookingId: number;
  paymentMethodId?: number | null;
  amount: number;
  currency: string;
  provider: string;
  paymentMethod: string;
  transactionRef?: string | null;
  providerPaymentId?: string | null;
  idempotencyKey: string;
  status: PaymentStatus;
  paidAt?: string | null;
  createdAt: string;
  attempts?: PaymentAttempt[];
  refunds?: Refund[];
}

export interface BookingResponse {
  id: number;
  bookingCode: string;
  userId: number;
  roomId: number;
  bookingType: BookingType;
  durationHours?: number | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  guestsCount: number;
  totalPrice: number;
  status: BookingStatus;
  hasReview: boolean;
  createdAt: string;
  hotelId?: number;
  hotelName?: string;
  hotelCity?: string;
  hotelThumbnail?: string | null;
  coverImage?: string | null;
  roomType?: string;
  payment?: Payment | null;
  refund?: Refund | null;
}

export type Booking = BookingResponse;

export interface VietQrPaymentInfo {
  qrUrl: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  orderCode: string;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus | 'PAID' | null;
}

export interface BookingPaymentStatusResponse {
  bookingId: number;
  bookingStatus: BookingStatus;
  paymentStatus: PaymentStatus | 'PAID' | null;
}
