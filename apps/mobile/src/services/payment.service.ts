import {
  ApiResponse,
  BookingResponse,
  ConfirmPaymentRequest,
  CreatePaymentUrlRequest,
  CreatePaymentUrlResponse,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export const paymentService = {
  async createPaymentUrl(payload: CreatePaymentUrlRequest): Promise<CreatePaymentUrlResponse> {
    const res = await apiClient.post<ApiResponse<CreatePaymentUrlResponse>>(
      '/payments/create-url',
      payload,
    );
    return res.data.data!;
  },

  async confirmPayment(payload: ConfirmPaymentRequest): Promise<BookingResponse> {
    const res = await apiClient.post<ApiResponse<BookingResponse>>('/payments/confirm', payload);
    return res.data.data!;
  },
};
