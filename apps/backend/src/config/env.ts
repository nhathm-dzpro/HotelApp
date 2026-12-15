import dotenv from 'dotenv';

dotenv.config();

export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_SECRET: process.env.JWT_SECRET ?? 'dev_secret_change_me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? '*',
  VNPAY_TMN_CODE: process.env.VNPAY_TMN_CODE ?? '',
  VNPAY_HASH_SECRET: process.env.VNPAY_HASH_SECRET ?? '',
  VNPAY_URL: process.env.VNPAY_URL ?? 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  VNPAY_RETURN_URL:
    process.env.VNPAY_RETURN_URL ?? 'http://localhost:3000/api/v1/payments/vnpay-return',
  VIETQR_BANK_ID: process.env.VIETQR_BANK_ID ?? '',
  VIETQR_ACCOUNT_NUMBER: process.env.VIETQR_ACCOUNT_NUMBER ?? '',
  VIETQR_ACCOUNT_NAME: process.env.VIETQR_ACCOUNT_NAME ?? '',
  SEPAY_API_KEY: process.env.SEPAY_API_KEY ?? '',
} as const;
