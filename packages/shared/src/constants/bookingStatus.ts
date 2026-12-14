export const BOOKING_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
} as const;

export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  [BOOKING_STATUS.PENDING]: 'Chờ xác nhận',
  [BOOKING_STATUS.CONFIRMED]: 'Đã xác nhận',
  [BOOKING_STATUS.CANCELLED]: 'Đã hủy',
  [BOOKING_STATUS.COMPLETED]: 'Hoàn thành',
};

export const BOOKING_TYPES = {
  OVERNIGHT: 'OVERNIGHT',
  HOURLY: 'HOURLY',
} as const;

export type BookingType = (typeof BOOKING_TYPES)[keyof typeof BOOKING_TYPES];

export const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

export const REFUND_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  SUCCEEDED: 'SUCCEEDED',
  FAILED: 'FAILED',
} as const;

export type RefundStatus = (typeof REFUND_STATUS)[keyof typeof REFUND_STATUS];

export const PAYMENT_METHOD_TYPES = {
  BANK: 'BANK',
  EWALLET: 'EWALLET',
} as const;

export type PaymentMethodType =
  (typeof PAYMENT_METHOD_TYPES)[keyof typeof PAYMENT_METHOD_TYPES];

export interface ProviderOption {
  code: string;
  name: string;
  type: PaymentMethodType;
}

export const BANK_PROVIDERS: ProviderOption[] = [
  { code: 'VCB', name: 'Vietcombank', type: 'BANK' },
  { code: 'TCB', name: 'Techcombank', type: 'BANK' },
  { code: 'MB', name: 'MB Bank', type: 'BANK' },
  { code: 'BIDV', name: 'BIDV', type: 'BANK' },
  { code: 'ACB', name: 'ACB', type: 'BANK' },
  { code: 'TPB', name: 'TPBank', type: 'BANK' },
];

export const EWALLET_PROVIDERS: ProviderOption[] = [
  { code: 'MOMO', name: 'MoMo', type: 'EWALLET' },
  { code: 'ZALOPAY', name: 'ZaloPay', type: 'EWALLET' },
  { code: 'VNPAY', name: 'VNPay', type: 'EWALLET' },
];

export const ALL_PAYMENT_PROVIDERS: ProviderOption[] = [
  ...BANK_PROVIDERS,
  ...EWALLET_PROVIDERS,
];
