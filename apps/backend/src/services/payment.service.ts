import crypto from 'crypto';
import {
  BookingStatus as PrismaBookingStatus,
  PaymentStatus as PrismaPaymentStatus,
} from '@prisma/client';
import {
  ALL_PAYMENT_PROVIDERS,
  BookingResponse,
  ConfirmPaymentRequest,
  CreatePaymentUrlRequest,
  CreatePaymentUrlResponse,
  VIETQR_BANKS,
  VietQrPaymentInfo,
} from '@hotel-booking/shared';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';
import { bookingInclude, formatBookingCode, mapBooking } from './booking.service';

const SANDBOX_OTP = '123456';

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

function resolveProviderName(code: string): string {
  const found = ALL_PAYMENT_PROVIDERS.find((p) => p.code === code.toUpperCase());
  return found ? found.name : code;
}

export function normalizeAccountNameAscii(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

export async function resolveActivePaymentConfig(): Promise<{
  bankId: string;
  accountNumber: string;
  accountName: string;
  updatedAt: string | null;
} | null> {
  const dbConfig = await prisma.paymentConfig.findUnique({ where: { id: 1 } });
  if (dbConfig && dbConfig.bankId && dbConfig.accountNumber && dbConfig.accountName) {
    return {
      bankId: dbConfig.bankId,
      accountNumber: dbConfig.accountNumber,
      accountName: dbConfig.accountName,
      updatedAt: dbConfig.updatedAt.toISOString(),
    };
  }
  if (env.VIETQR_BANK_ID && env.VIETQR_ACCOUNT_NUMBER && env.VIETQR_ACCOUNT_NAME) {
    return {
      bankId: env.VIETQR_BANK_ID.trim().toUpperCase(),
      accountNumber: env.VIETQR_ACCOUNT_NUMBER.trim(),
      accountName: normalizeAccountNameAscii(env.VIETQR_ACCOUNT_NAME),
      updatedAt: null,
    };
  }
  return null;
}

export async function getVietQrForBooking(
  userId: number,
  bookingId: number,
): Promise<VietQrPaymentInfo> {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError('ID đơn đặt phòng không hợp lệ', 400);
  }

  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: {
      payments: { orderBy: { createdAt: 'desc' } },
    },
  });

  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }

  const config = await resolveActivePaymentConfig();
  if (!config) {
    throw new AppError('Hệ thống chưa cấu hình tài khoản ngân hàng nhận tiền', 400);
  }

  const amount = Math.round(Number(booking.totalPrice));
  const orderCode = `HOTEL${booking.id}`;

  const succeededPayment = booking.payments.find(
    (p) => p.status === PrismaPaymentStatus.SUCCEEDED,
  );
  let activePayment = succeededPayment ?? booking.payments.find((p) => p.status === PrismaPaymentStatus.PENDING);

  // Ensure a PENDING VietQR payment record exists so Admin can confirm it seamlessly
  if (!activePayment && booking.status === PrismaBookingStatus.pending) {
    activePayment = await prisma.payment.create({
      data: {
        bookingId: booking.id,
        amount,
        currency: 'VND',
        provider: 'VIETQR',
        paymentMethodName: `VietQR (${config.bankId})`,
        transactionRef: orderCode,
        idempotencyKey: `vietqr_b${booking.id}_${Date.now()}`,
        status: PrismaPaymentStatus.PENDING,
      },
    });
  }

  const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(config.bankId)}-${encodeURIComponent(config.accountNumber)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(config.accountName)}`;
  const matchedBank = VIETQR_BANKS.find(
    (b) => b.bankId.toUpperCase() === config.bankId.toUpperCase(),
  );

  return {
    qrUrl,
    bankId: config.bankId,
    bankName: matchedBank ? matchedBank.shortName : config.bankId,
    accountNumber: config.accountNumber,
    accountName: config.accountName,
    amount,
    orderCode,
    bookingStatus: booking.status,
    paymentStatus:
      activePayment?.status === PrismaPaymentStatus.SUCCEEDED
        ? 'PAID'
        : (activePayment?.status ?? 'PENDING'),
  };
}

export interface SepayWebhookPayload {
  id?: number | string;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  subAccount?: string | null;
  code?: string | null;
  content?: string;
  transferType?: string;
  description?: string;
  transferAmount?: number;
  referenceCode?: string;
}

export async function handleSepayWebhook(
  authHeader: string | undefined,
  payload: SepayWebhookPayload,
): Promise<{ success: boolean; matched: boolean; bookingId?: number; reason?: string }> {
  // 1. Verify SePay API Key header: "Authorization: Apikey <SEPAY_API_KEY>"
  if (env.SEPAY_API_KEY) {
    const matchAuth = typeof authHeader === 'string' ? /^Apikey\s+(.+)$/i.exec(authHeader.trim()) : null;
    const providedKey = matchAuth ? matchAuth[1].trim() : '';
    const expectedBuf = Buffer.from(env.SEPAY_API_KEY, 'utf-8');
    const providedBuf = Buffer.from(providedKey, 'utf-8');
    const isValidKey =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!isValidKey) {
      throw new AppError('Unauthorized SePay webhook API key', 401);
    }
  } else {
    console.warn(
      '[SePay Webhook] Cảnh báo: Chưa cấu hình SEPAY_API_KEY trong .env — bỏ qua bước xác thực header.',
    );
  }

  // 2. Only process incoming transfers
  if (payload.transferType && payload.transferType.toLowerCase() !== 'in') {
    return { success: true, matched: false, reason: 'not_incoming_transfer' };
  }

  const content = String(payload.content ?? payload.description ?? '');
  const transferAmount = Number(payload.transferAmount ?? 0);
  const referenceCode = payload.referenceCode
    ? String(payload.referenceCode).trim()
    : payload.id !== undefined
      ? `SEPAY_${String(payload.id)}`
      : `SEPAY_${Date.now()}`;

  // 3. Extract bookingId via /HOTEL(\d+)/i
  const orderMatch = /HOTEL(\d+)/i.exec(content);
  if (!orderMatch) {
    return { success: true, matched: false, reason: 'no_booking_code_in_content' };
  }

  const bookingId = Number(orderMatch[1]);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return { success: true, matched: false, reason: 'invalid_booking_id' };
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      room: { select: { hotel: { select: { name: true } } } },
      payments: {
        orderBy: { createdAt: 'desc' },
        include: { attempts: { orderBy: { attemptNumber: 'desc' } } },
      },
    },
  });

  if (!booking) {
    return { success: true, matched: false, bookingId, reason: 'booking_not_found' };
  }
  if (booking.status === PrismaBookingStatus.cancelled) {
    return { success: true, matched: false, bookingId, reason: 'booking_cancelled' };
  }

  const expectedAmount = Math.round(Number(booking.totalPrice));
  if (Number.isNaN(transferAmount) || transferAmount < expectedAmount) {
    console.warn(
      `[SePay Webhook] Booking #${bookingId}: Số tiền chuyển (${transferAmount}) nhỏ hơn tổng đơn (${expectedAmount}).`,
    );
    return { success: true, matched: false, bookingId, reason: 'insufficient_amount' };
  }

  // 4. Mark Payment as PAID (SUCCEEDED) and KEEP Booking.status = pending for Admin approval
  await prisma.$transaction(async (tx) => {
    const alreadyPaid = booking.payments.some(
      (p) => p.status === PrismaPaymentStatus.SUCCEEDED,
    );
    if (alreadyPaid) return;

    const now = new Date();
    const orderCode = `HOTEL${booking.id}`;
    const latestPayment = booking.payments[0] ?? null;
    const providerLabel = payload.gateway ? `VietQR · ${payload.gateway}` : 'VietQR (SePay)';

    if (latestPayment) {
      const nextAttempt =
        latestPayment.attempts.reduce((max, a) => Math.max(max, a.attemptNumber), 0) + 1;
      await tx.paymentAttempt.create({
        data: {
          paymentId: latestPayment.id,
          attemptNumber: nextAttempt,
          providerReference: referenceCode,
          status: 'SUCCEEDED',
          startedAt: now,
          completedAt: now,
        },
      });
      await tx.payment.update({
        where: { id: latestPayment.id },
        data: {
          status: PrismaPaymentStatus.SUCCEEDED,
          provider: 'VIETQR',
          paymentMethodName: providerLabel,
          transactionRef: orderCode,
          providerPaymentId: referenceCode,
          paidAt: now,
        },
      });
    } else {
      const createdPayment = await tx.payment.create({
        data: {
          bookingId: booking.id,
          amount: expectedAmount,
          currency: 'VND',
          provider: 'VIETQR',
          paymentMethodName: providerLabel,
          transactionRef: orderCode,
          providerPaymentId: referenceCode,
          idempotencyKey: `sepay_b${booking.id}_${referenceCode}`,
          status: PrismaPaymentStatus.SUCCEEDED,
          paidAt: now,
        },
      });
      await tx.paymentAttempt.create({
        data: {
          paymentId: createdPayment.id,
          attemptNumber: 1,
          providerReference: referenceCode,
          status: 'SUCCEEDED',
          startedAt: now,
          completedAt: now,
        },
      });
    }

    // Do NOT auto-confirm booking; keep status = pending for Admin to approve room
    const bookingCode = formatBookingCode(booking.id);
    const hotelName = booking.room?.hotel.name ?? 'khách sạn';
    await tx.notification.create({
      data: {
        userId: booking.userId,
        title: 'Chuyển tiền thành công!',
        message: `Hệ thống đã nhận ${transferAmount.toLocaleString('vi-VN')} ₫ cho đơn ${bookingCode} tại ${hotelName}. Đơn đang chờ khách sạn duyệt phòng.`,
        type: 'payment_received',
      },
    });
  });

  return { success: true, matched: true, bookingId };
}

export async function createPaymentUrl(
  userId: number,
  input: CreatePaymentUrlRequest,
  clientIp: string,
  headerIdempotencyKey?: string,
): Promise<CreatePaymentUrlResponse> {
  const idempotencyKey =
    (headerIdempotencyKey && headerIdempotencyKey.trim()) ||
    input.idempotencyKey?.trim() ||
    `pay_b${input.bookingId}_${crypto.randomUUID()}`;

  // 1. Idempotency check: return existing payment without creating duplicates
  const existingByKey = await prisma.payment.findUnique({
    where: { idempotencyKey },
    include: {
      booking: { select: { userId: true } },
      paymentMethod: true,
    },
  });

  if (existingByKey) {
    if (existingByKey.booking.userId !== userId) {
      throw new AppError('Idempotency-Key không hợp lệ cho tài khoản hiện tại', 403);
    }

    const expiresAt = new Date(existingByKey.createdAt.getTime() + 15 * 60 * 1000);
    const txnRef = existingByKey.transactionRef ?? `HB${existingByKey.bookingId}_${existingByKey.id}`;
    const mode = existingByKey.paymentMethodId
      ? 'linked_account'
      : existingByKey.provider === 'VNPAY' && env.VNPAY_TMN_CODE && env.VNPAY_HASH_SECRET
        ? 'vnpay_sandbox'
        : 'sandbox_checkout';

    return {
      paymentId: existingByKey.id,
      bookingId: existingByKey.bookingId,
      provider: existingByKey.provider,
      providerName:
        existingByKey.paymentMethod?.providerName ?? resolveProviderName(existingByKey.provider),
      amount: existingByKey.amount,
      currency: existingByKey.currency,
      status: existingByKey.status,
      transactionRef: txnRef,
      idempotencyKey: existingByKey.idempotencyKey,
      isIdempotentReplay: true,
      paymentMethodId: existingByKey.paymentMethodId,
      maskedAccount: existingByKey.paymentMethod?.maskedAccount ?? null,
      accountHolder: existingByKey.paymentMethod?.accountHolder ?? null,
      paymentUrl: `sandbox://hotel-booking/pay?provider=${existingByKey.provider}&txnRef=${txnRef}&amount=${existingByKey.amount}`,
      mode,
      qrContent: `HOTELBOOKING|${existingByKey.provider}|${txnRef}|${existingByKey.amount}|${formatBookingCode(existingByKey.bookingId)}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  // 2. Validate booking & check no SUCCEEDED payment already exists
  const booking = await prisma.booking.findFirst({
    where: { id: input.bookingId, userId },
    include: { payments: true },
  });

  if (!booking) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }
  if (booking.status === PrismaBookingStatus.cancelled) {
    throw new AppError('Không thể thanh toán đơn đặt phòng đã bị hủy', 400);
  }

  const alreadyPaid = booking.payments.some((p) => p.status === PrismaPaymentStatus.SUCCEEDED);
  if (alreadyPaid) {
    throw new AppError('Đơn đặt phòng này đã được thanh toán thành công trước đó', 409);
  }

  // 3. Validate linked PaymentMethod if provided
  let linkedMethod: {
    id: number;
    providerCode: string;
    providerName: string;
    maskedAccount: string;
    accountHolder: string;
  } | null = null;

  if (input.paymentMethodId) {
    const pm = await prisma.paymentMethod.findFirst({
      where: { id: input.paymentMethodId, userId, status: 'ACTIVE' },
    });
    if (!pm) {
      throw new AppError('Tài khoản ngân hàng / ví đã liên kết không tồn tại hoặc đã hủy', 404);
    }
    linkedMethod = {
      id: pm.id,
      providerCode: pm.providerCode,
      providerName: pm.providerName,
      maskedAccount: pm.maskedAccount,
      accountHolder: pm.accountHolder,
    };
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
  const amount = Math.round(Number(booking.totalPrice));
  const providerCode = linkedMethod ? linkedMethod.providerCode : input.provider.toUpperCase();
  const providerName = linkedMethod
    ? linkedMethod.providerName
    : resolveProviderName(providerCode);
  const paymentMethodName = linkedMethod
    ? `${linkedMethod.providerName} (${linkedMethod.maskedAccount})`
    : providerName;

  const transactionRef = `HB${booking.id}_${Date.now()}_${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const orderInfo = `Thanh toan don dat phong ${formatBookingCode(booking.id)}`;

  // Build external URL OUTSIDE database transaction
  const hasVnpayCredentials = Boolean(env.VNPAY_TMN_CODE && env.VNPAY_HASH_SECRET);
  const isRealVnpay = !linkedMethod && providerCode === 'VNPAY' && hasVnpayCredentials;
  const mode: CreatePaymentUrlResponse['mode'] = linkedMethod
    ? 'linked_account'
    : isRealVnpay
      ? 'vnpay_sandbox'
      : 'sandbox_checkout';

  const paymentUrl = isRealVnpay
    ? buildVnpaySandboxUrl({
        transactionRef,
        amount,
        orderInfo,
        clientIp,
        now,
        expiresAt,
      })
    : `sandbox://hotel-booking/pay?provider=${providerCode}&txnRef=${transactionRef}&amount=${amount}`;

  // 4. Persist new Payment record (1 Booking - N Payment supports retries)
  const payment = await prisma.payment.create({
    data: {
      bookingId: booking.id,
      paymentMethodId: linkedMethod?.id ?? null,
      amount,
      currency: 'VND',
      provider: providerCode,
      paymentMethodName,
      transactionRef,
      idempotencyKey,
      status: PrismaPaymentStatus.PENDING,
    },
  });

  const qrContent = `HOTELBOOKING|${providerCode}|${transactionRef}|${amount}|${formatBookingCode(booking.id)}`;

  return {
    paymentId: payment.id,
    bookingId: booking.id,
    provider: providerCode,
    providerName,
    amount,
    currency: payment.currency,
    status: payment.status,
    transactionRef,
    idempotencyKey: payment.idempotencyKey,
    isIdempotentReplay: false,
    paymentMethodId: linkedMethod?.id ?? null,
    maskedAccount: linkedMethod?.maskedAccount ?? null,
    accountHolder: linkedMethod?.accountHolder ?? null,
    paymentUrl,
    mode,
    qrContent,
    expiresAt: expiresAt.toISOString(),
  };
}

export async function confirmPayment(
  userId: number,
  input: ConfirmPaymentRequest,
): Promise<BookingResponse> {
  // Perform all atomic DB state updates inside prisma.$transaction (zero external calls)
  const result = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findFirst({
      where: { id: input.bookingId, userId },
      include: bookingInclude,
    });

    if (!booking) {
      throw new AppError('Không tìm thấy đơn đặt phòng', 404);
    }

    const payment = input.paymentId
      ? booking.payments.find((p) => p.id === input.paymentId)
      : booking.payments.find((p) => p.transactionRef === input.transactionRef);

    if (!payment) {
      throw new AppError('Không tìm thấy giao dịch thanh toán tương ứng', 404);
    }

    // Already succeeded -> idempotent replay
    if (payment.status === PrismaPaymentStatus.SUCCEEDED) {
      return { ok: true as const, booking };
    }

    const maxAttempt = payment.attempts.reduce((max, a) => Math.max(max, a.attemptNumber), 0);
    const nextAttemptNumber = maxAttempt + 1;
    const now = new Date();
    const providerRef = `PRV_${payment.provider}_${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const hotelName = booking.room?.hotel.name ?? 'khách sạn';
    const bookingCode = formatBookingCode(booking.id);

    // Case A: User explicitly cancelled payment
    if (input.success === false) {
      await tx.paymentAttempt.create({
        data: {
          paymentId: payment.id,
          attemptNumber: nextAttemptNumber,
          providerReference: providerRef,
          status: 'CANCELLED',
          failureCode: 'USER_CANCELLED',
          failureMessage: input.failureReason || 'Người dùng đã hủy giao dịch thanh toán',
          startedAt: now,
          completedAt: now,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PrismaPaymentStatus.CANCELLED },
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
          message: `Giao dịch ${payment.transactionRef ?? ''} cho đơn ${bookingCode} tại ${hotelName} đã bị hủy.`,
          type: 'booking_cancelled',
        },
      });

      return { ok: true as const, booking: cancelled };
    }

    // Case B: Linked Bank / E-Wallet requires OTP verification ('123456')
    if (payment.paymentMethodId && input.otp !== SANDBOX_OTP) {
      await tx.paymentAttempt.create({
        data: {
          paymentId: payment.id,
          attemptNumber: nextAttemptNumber,
          providerReference: providerRef,
          status: 'FAILED',
          failureCode: 'INVALID_OTP',
          failureMessage: 'Mã OTP xác thực giao dịch không chính xác',
          startedAt: now,
          completedAt: now,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PrismaPaymentStatus.FAILED },
      });

      return {
        ok: false as const,
        statusCode: 400,
        errorMessage: 'Mã OTP không chính xác. Vui lòng kiểm tra và thử lại (Mã Sandbox: 123456).',
      };
    }

    // Case C: Payment Succeeded -> atomically update Attempt + Payment + Booking + Notification
    await tx.paymentAttempt.create({
      data: {
        paymentId: payment.id,
        attemptNumber: nextAttemptNumber,
        providerReference: providerRef,
        status: 'SUCCEEDED',
        startedAt: now,
        completedAt: now,
      },
    });

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: PrismaPaymentStatus.SUCCEEDED,
        providerPaymentId: providerRef,
        paidAt: now,
      },
    });

    const confirmed = await tx.booking.update({
      where: { id: booking.id },
      data: { status: PrismaBookingStatus.confirmed },
      include: bookingInclude,
    });

    const isHourly = confirmed.bookingType === 'HOURLY';
    const checkInIso = confirmed.checkIn.toISOString().slice(0, 10);
    const checkOutIso = confirmed.checkOut.toISOString().slice(0, 10);
    const stayLabel = isHourly
      ? `Theo giờ (${confirmed.durationHours ?? 1} giờ · ${checkInIso})`
      : `${checkInIso} → ${checkOutIso}`;

    await tx.notification.create({
      data: {
        userId,
        title: 'Đặt phòng thành công!',
        message: `Đơn ${bookingCode} tại ${hotelName} (${stayLabel}) đã thanh toán ${payment.amount.toLocaleString('vi-VN')} ₫ thành công qua ${payment.paymentMethodName}.`,
        type: 'booking_confirmed',
      },
    });

    return { ok: true as const, booking: confirmed };
  });

  if (!result.ok) {
    throw new AppError(result.errorMessage, result.statusCode);
  }

  return mapBooking(result.booking);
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
    paymentId: payment.id,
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
