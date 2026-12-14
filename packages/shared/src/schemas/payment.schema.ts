import { z } from 'zod';
import { PaymentMethodType, PaymentStatus } from '../constants/bookingStatus';

export const PAYMENT_PROVIDERS = {
  VNPAY: 'VNPAY',
  MOMO: 'MOMO',
  ZALOPAY: 'ZALOPAY',
  BANK: 'BANK',
} as const;

export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[keyof typeof PAYMENT_PROVIDERS];

export const initiateLinkPaymentMethodSchema = z
  .object({
    type: z.enum(['BANK', 'EWALLET']),
    providerCode: z.enum(['VCB', 'TCB', 'MB', 'BIDV', 'ACB', 'TPB', 'MOMO', 'ZALOPAY', 'VNPAY']),
    accountNumber: z
      .string()
      .trim()
      .regex(/^[0-9]{6,20}$/, 'Số tài khoản / SĐT ví phải gồm 6–20 chữ số'),
    accountHolder: z
      .string()
      .trim()
      .min(2, 'Tên chủ tài khoản phải có ít nhất 2 ký tự')
      .max(120),
    nationalId: z
      .string()
      .trim()
      .regex(/^[0-9]{9,12}$/, 'CCCD/CMND phải gồm 9–12 chữ số')
      .optional()
      .or(z.literal('')),
  })
  .refine(
    (data) => {
      if (data.type === 'BANK') {
        return ['VCB', 'TCB', 'MB', 'BIDV', 'ACB', 'TPB'].includes(data.providerCode);
      }
      return ['MOMO', 'ZALOPAY', 'VNPAY'].includes(data.providerCode);
    },
    {
      message: 'Nhà cung cấp không khớp với loại phương thức đã chọn',
      path: ['providerCode'],
    },
  )
  .refine(
    (data) => {
      if (data.type === 'BANK') {
        return Boolean(data.nationalId && data.nationalId.length >= 9);
      }
      return true;
    },
    {
      message: 'Vui lòng nhập số CCCD/CMND để liên kết ngân hàng',
      path: ['nationalId'],
    },
  );

export const verifyLinkPaymentMethodSchema = z.object({
  sessionId: z.string().trim().min(8, 'Phiên xác thực OTP không hợp lệ'),
  otp: z.string().trim().regex(/^[0-9]{6}$/, 'Mã OTP phải gồm đúng 6 chữ số'),
});

export const createPaymentUrlSchema = z.object({
  bookingId: z.number().int().positive('bookingId không hợp lệ'),
  provider: z.string().trim().min(2).max(30),
  paymentMethodId: z.number().int().positive().optional(),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export const confirmPaymentSchema = z.object({
  bookingId: z.number().int().positive('bookingId không hợp lệ'),
  paymentId: z.number().int().positive().optional(),
  transactionRef: z.string().trim().min(4, 'Mã giao dịch không hợp lệ').max(100),
  otp: z.string().trim().max(10).optional(),
  success: z.boolean().optional().default(true),
  failureReason: z.string().trim().max(255).optional(),
});

export type InitiateLinkPaymentMethodRequest = z.infer<typeof initiateLinkPaymentMethodSchema>;
export type VerifyLinkPaymentMethodRequest = z.infer<typeof verifyLinkPaymentMethodSchema>;
export type CreatePaymentUrlRequest = z.infer<typeof createPaymentUrlSchema>;
export type ConfirmPaymentRequest = z.infer<typeof confirmPaymentSchema>;

export interface PaymentMethodDTO {
  id: number;
  userId: number;
  type: PaymentMethodType;
  providerCode: string;
  providerName: string;
  maskedAccount: string;
  accountHolder: string;
  isDefault: boolean;
  status: string;
  createdAt: string;
}

export interface InitiateLinkPaymentMethodResponse {
  sessionId: string;
  type: PaymentMethodType;
  providerCode: string;
  providerName: string;
  maskedAccount: string;
  accountHolder: string;
  expiresInSeconds: number;
  sandboxOtpHint: string;
}

export interface CreatePaymentUrlResponse {
  paymentId: number;
  bookingId: number;
  provider: string;
  providerName: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  transactionRef: string;
  idempotencyKey: string;
  isIdempotentReplay: boolean;
  paymentMethodId?: number | null;
  maskedAccount?: string | null;
  accountHolder?: string | null;
  paymentUrl: string;
  mode: 'vnpay_sandbox' | 'sandbox_checkout' | 'linked_account';
  qrContent: string;
  expiresAt: string;
}
