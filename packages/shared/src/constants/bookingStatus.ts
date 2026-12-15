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

export interface VietQrBankOption {
  bankId: string;
  shortName: string;
  fullName: string;
}

export const VIETQR_BANKS: VietQrBankOption[] = [
  { bankId: 'MB', shortName: 'MB Bank', fullName: 'Ngân hàng TMCP Quân Đội (MB Bank)' },
  { bankId: 'VCB', shortName: 'Vietcombank', fullName: 'Ngân hàng TMCP Ngoại Thương (Vietcombank)' },
  { bankId: 'TCB', shortName: 'Techcombank', fullName: 'Ngân hàng TMCP Kỹ Thương (Techcombank)' },
  { bankId: 'ACB', shortName: 'ACB', fullName: 'Ngân hàng TMCP Á Châu (ACB)' },
  { bankId: 'BIDV', shortName: 'BIDV', fullName: 'Ngân hàng TMCP Đầu Tư & Phát Triển (BIDV)' },
  { bankId: 'ICB', shortName: 'VietinBank', fullName: 'Ngân hàng TMCP Công Thương (VietinBank)' },
  { bankId: 'TPB', shortName: 'TPBank', fullName: 'Ngân hàng TMCP Tiên Phong (TPBank)' },
  { bankId: 'VPB', shortName: 'VPBank', fullName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)' },
  { bankId: 'STB', shortName: 'Sacombank', fullName: 'Ngân hàng TMCP Sài Gòn Thương Tín (Sacombank)' },
  { bankId: 'VBA', shortName: 'Agribank', fullName: 'Ngân hàng Nông Nghiệp & PTNT (Agribank)' },
  { bankId: 'VIB', shortName: 'VIB', fullName: 'Ngân hàng TMCP Quốc Tế (VIB)' },
  { bankId: 'OCB', shortName: 'OCB', fullName: 'Ngân hàng TMCP Phương Đông (OCB)' },
  { bankId: 'SHB', shortName: 'SHB', fullName: 'Ngân hàng TMCP Sài Gòn - Hà Nội (SHB)' },
  { bankId: 'HDB', shortName: 'HDBank', fullName: 'Ngân hàng TMCP Phát Triển TP.HCM (HDBank)' },
  { bankId: 'MSB', shortName: 'MSB', fullName: 'Ngân hàng TMCP Hàng Hải (MSB)' },
];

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
