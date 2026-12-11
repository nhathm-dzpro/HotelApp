import { z } from 'zod';

export const PAYMENT_PROVIDERS = {
  VNPAY: 'VNPAY',
  MOMO: 'MOMO',
} as const;

export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[keyof typeof PAYMENT_PROVIDERS];

export const createPaymentUrlSchema = z.object({
  bookingId: z.number().int().positive('bookingId không hợp lệ'),
  provider: z.enum(['VNPAY', 'MOMO']),
});

export const confirmPaymentSchema = z.object({
  bookingId: z.number().int().positive('bookingId không hợp lệ'),
  transactionRef: z.string().trim().min(4, 'Mã giao dịch không hợp lệ').max(100),
  success: z.boolean().optional().default(true),
});

export type CreatePaymentUrlRequest = z.infer<typeof createPaymentUrlSchema>;
export type ConfirmPaymentRequest = z.infer<typeof confirmPaymentSchema>;

export interface CreatePaymentUrlResponse {
  paymentId: number;
  bookingId: number;
  provider: PaymentProvider;
  amount: number;
  transactionRef: string;
  paymentUrl: string;
  mode: 'vnpay_sandbox' | 'sandbox_checkout';
  qrContent: string;
  expiresAt: string;
}
