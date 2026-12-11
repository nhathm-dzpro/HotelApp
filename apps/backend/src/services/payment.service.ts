import crypto from 'crypto';
import {
  BookingStatus as PrismaBookingStatus,
  PaymentStatus as PrismaPaymentStatus,
} from '@prisma/client';
import {
  BookingResponse,
  ConfirmPaymentRequest,
  CreatePaymentUrlRequest,
  CreatePaymentUrlResponse,
} from '@hotel-booking/shared';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';
import { bookingInclude, formatBookingCode, mapBooking } from './booking.service';

function formatVnpayDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}` +
    `${pad(date.getMonth() + 1)}` +
    `${pad(date.getDate())}` +
    `${pad(date.getHours())}` +
    `${pad(date.getMinutes())}` +
    `${pad(date.getSeconds())}`
  );
}

function encodeVnpayValue(val: string): string {
  return encodeURIComponent(val).replace(/%20/g, '+');
}

function buildSortedSignData(params: Record<string, string>): string {
  return Object.keys(params)
    .sort()
    .map((key) => `${encodeURIComponent(key)}=${encodeVnpayValue(params[key])}`)
    .join('&');
}

function signHmacSha512(data: string, secret: string): string {
  return crypto.createHmac('sha512', secret).update(Buffer.from(data, 'utf-8')).digest('hex');
}

function buildVnpaySandboxUrl(params: {
  transactionRef: string;
  amount: number;
  orderInfo: string;
  clientIp: string;
  now: Date;
  expiresAt: Date;
}): string {
  const vnpParams: Record<string, string> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: env.VNPAY_TMN_CODE,
    vnp_Locale: 'vn',
    vnp_CurrCode: 'VND',
    vnp_TxnRef: params.transactionRef,
    vnp_OrderInfo: params.orderInfo,
    vnp_OrderType: 'other',
    vnp_Amount: String(Math.round(params.amount * 100)),
    vnp_ReturnUrl: env.VNPAY_RETURN_URL,
    vnp_IpAddr: params.clientIp || '127.0.0.1',
    vnp_CreateDate: formatVnpayDate(params.now),
    vnp_ExpireDate: formatVnpayDate(params.expiresAt),
  };

  const signData = buildSortedSignData(vnpParams);
  const secureHash = signHmacSha512(signData, env.VNPAY_HASH_SECRET);
  return `${env.VNPAY_URL}?${signData}&vnp_SecureHash=${secureHash}`;
}

export async function createPaymentUrl(
  userId: number,
  input: CreatePaymentUrlRequest,
  clientIp: string,
): Promise<CreatePaymentUrlResponse> {
  const booking = await prisma.booking.findFirst({
    where: { id: input.bookingId, userId },
    include: bookingInclude,
  });

  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }
  if (booking.status === PrismaBookingStatus.cancelled) {
    throw new AppError('Không thể thanh toán đơn đặt phòng đã bị hủy', 400);
  }
  if (booking.payment?.status === PrismaPaymentStatus.paid) {
    throw new AppError('Đơn đặt phòng này đã được thanh toán trước đó', 409);
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
  const amount = Number(booking.totalPrice);
  const transactionRef = `HB${booking.id}_${Date.now()}`;
  const orderInfo = `Thanh toan don dat phong ${formatBookingCode(booking.id)}`;

  const payment = await prisma.payment.upsert({
    where: { bookingId: booking.id },
    update: {
      provider: input.provider,
      paymentMethod: input.provider,
      amount,
      transactionRef,
      status: PrismaPaymentStatus.pending,
    },
    create: {
      bookingId: booking.id,
      provider: input.provider,
      paymentMethod: input.provider,
      amount,
      transactionRef,
      status: PrismaPaymentStatus.pending,
    },
  });

  const hasVnpayCredentials = Boolean(env.VNPAY_TMN_CODE && env.VNPAY_HASH_SECRET);
  const isRealVnpay = input.provider === 'VNPAY' && hasVnpayCredentials;

  const paymentUrl = isRealVnpay
    ? buildVnpaySandboxUrl({
        transactionRef,
        amount,
        orderInfo,
        clientIp,
        now,
        expiresAt,
      })
    : `sandbox://hotel-booking/pay?provider=${input.provider}&txnRef=${transactionRef}&amount=${amount}`;

  const qrContent = `HOTELBOOKING|${input.provider}|${transactionRef}|${amount}|${formatBookingCode(booking.id)}`;

  return {
    paymentId: payment.id,
    bookingId: booking.id,
    provider: input.provider,
    amount,
    transactionRef,
    paymentUrl,
    mode: isRealVnpay ? 'vnpay_sandbox' : 'sandbox_checkout',
    qrContent,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function confirmPayment(
  userId: number,
  input: ConfirmPaymentRequest,
): Promise<BookingResponse> {
  const updatedBooking = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({
      where: { id: input.bookingId, userId },
      include: bookingInclude,
    });

    if (!booking || !booking.payment) {
      throw new AppError('Không tìm thấy giao dịch thanh toán', 404);
    }

    if (
      booking.payment.transactionRef &&
      booking.payment.transactionRef !== input.transactionRef
    ) {
      throw new AppError('Mã giao dịch không khớp', 400);
    }

    if (booking.payment.status === PrismaPaymentStatus.paid) {
      return booking;
    }

    const hotelName = booking.room?.hotel.name ?? 'khách sạn';
    const bookingCode = formatBookingCode(booking.id);
    const providerLabel = booking.payment.provider === 'MOMO' ? 'MoMo' : 'VNPay';

    if (input.success === false) {
      await tx.payment.update({
        where: { id: booking.payment.id },
        data: { status: PrismaPaymentStatus.failed },
      });

      const cancelled = await tx.booking.update({
        where: { id: booking.id },
        data: { status: PrismaBookingStatus.cancelled },
        include: bookingInclude,
      });

      await tx.notification.create({
        data: {
          userId,
          title: 'Thanh toán đã bị hủy',
          message: `Giao dịch ${input.transactionRef} cho đơn ${bookingCode} tại ${hotelName} đã bị hủy.`,
          type: 'booking_cancelled',
        },
      });

      return cancelled;
    }

    await tx.payment.update({
      where: { id: booking.payment.id },
      data: {
        status: PrismaPaymentStatus.paid,
        paidAt: new Date(),
      },
    });

    const confirmed = await tx.booking.update({
      where: { id: booking.id },
      data: { status: PrismaBookingStatus.confirmed },
      include: bookingInclude,
    });

    const checkInIso = confirmed.checkIn.toISOString().slice(0, 10);
    const checkOutIso = confirmed.checkOut.toISOString().slice(0, 10);

    await tx.notification.create({
      data: {
        userId,
        title: 'Đặt phòng thành công!',
        message: `Đơn ${bookingCode} tại ${hotelName} (${checkInIso} → ${checkOutIso}) đã thanh toán thành công qua ${providerLabel}.`,
        type: 'booking_confirmed',
      },
    });

    return confirmed;
  });

  return mapBooking(updatedBooking);
}

export async function handleVnpayReturn(
  rawQuery: Record<string, unknown>,
): Promise<{
  verified: boolean;
  responseCode: string;
  transactionRef: string;
  booking?: BookingResponse;
}> {
  const queryParams: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawQuery)) {
    if (typeof value === 'string') {
      queryParams[key] = value;
    }
  }

  const receivedHash = queryParams.vnp_SecureHash ?? '';
  const transactionRef = queryParams.vnp_TxnRef ?? '';
  const responseCode = queryParams.vnp_ResponseCode ?? '99';

  delete queryParams.vnp_SecureHash;
  delete queryParams.vnp_SecureHashType;

  if (!transactionRef) {
    throw new AppError('Thiếu mã giao dịch vnp_TxnRef', 400);
  }

  let verified = true;
  if (env.VNPAY_HASH_SECRET) {
    const signData = buildSortedSignData(queryParams);
    const expectedHash = signHmacSha512(signData, env.VNPAY_HASH_SECRET);
    verified = receivedHash.toLowerCase() === expectedHash.toLowerCase();
  }

  if (!verified) {
    throw new AppError('Chữ ký VNPay không hợp lệ', 400);
  }

  const payment = await prisma.payment.findUnique({
    where: { transactionRef },
    include: { booking: true },
  });

  if (!payment) {
    throw new AppError('Không tìm thấy giao dịch tương ứng', 404);
  }

  const booking = await confirmPayment(payment.booking.userId, {
    bookingId: payment.bookingId,
    transactionRef,
    success: responseCode === '00',
  });

  return {
    verified: true,
    responseCode,
    transactionRef,
    booking,
  };
}
