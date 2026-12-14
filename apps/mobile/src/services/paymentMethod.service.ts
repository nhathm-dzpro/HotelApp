import {
  ApiResponse,
  InitiateLinkPaymentMethodRequest,
  InitiateLinkPaymentMethodResponse,
  PaymentMethodDTO,
  VerifyLinkPaymentMethodRequest,
} from '@hotel-booking/shared';
import { apiClient } from './api';

export const paymentMethodService = {
  async getPaymentMethods(): Promise<PaymentMethodDTO[]> {
    const res = await apiClient.get<ApiResponse<PaymentMethodDTO[]>>('/payment-methods');
    return res.data.data ?? [];
  },

  async initiateLink(
    payload: InitiateLinkPaymentMethodRequest,
  ): Promise<InitiateLinkPaymentMethodResponse> {
    const res = await apiClient.post<ApiResponse<InitiateLinkPaymentMethodResponse>>(
      '/payment-methods/initiate-link',
      payload,
    );
    return res.data.data!;
  },

  async verifyLink(payload: VerifyLinkPaymentMethodRequest): Promise<PaymentMethodDTO> {
    const res = await apiClient.post<ApiResponse<PaymentMethodDTO>>(
      '/payment-methods/verify-link',
      payload,
    );
    return res.data.data!;
  },

  async setDefault(id: number): Promise<PaymentMethodDTO> {
    const res = await apiClient.patch<ApiResponse<PaymentMethodDTO>>(
      `/payment-methods/${id}/default`,
    );
    return res.data.data!;
  },

  async removePaymentMethod(id: number): Promise<void> {
    await apiClient.delete(`/payment-methods/${id}`);
  },
};
