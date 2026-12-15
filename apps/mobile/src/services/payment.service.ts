import {
  ApiResponse,
  BookingPaymentStatusResponse,
  BookingResponse,
  ConfirmPaymentRequest,
  CreatePaymentUrlRequest,
  CreatePaymentUrlResponse,
  VietQrPaymentInfo,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export const paymentService = {
  async getVietQr(bookingId: number): Promise<VietQrPaymentInfo> {
    const res = await apiClient.get<ApiResponse<VietQrPaymentInfo>>(
      `/payments/vietqr/${bookingId}`,
    );
    return res.data.data!;
  },

  async getBookingPaymentStatus(bookingId: number): Promise<BookingPaymentStatusResponse> {
    const res = await apiClient.get<ApiResponse<BookingPaymentStatusResponse>>(
      `/bookings/${bookingId}/payment-status`,
      {
        params: { _t: Date.now() },
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
      },
    );
    return res.data.data!;
  },

  async createPaymentUrl(
    payload: CreatePaymentUrlRequest,
    idempotencyKey?: string,
  ): Promise<CreatePaymentUrlResponse> {
    const res = await apiClient.post<ApiResponse<CreatePaymentUrlResponse>>(
      '/payments/create-url',
      payload,
      {
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      },
    );
    return res.data.data!;
  },

  async confirmPayment(payload: ConfirmPaymentRequest): Promise<BookingResponse> {
    const res = await apiClient.post<ApiResponse<BookingResponse>>('/payments/confirm', payload);
    return res.data.data!;
  },
};
