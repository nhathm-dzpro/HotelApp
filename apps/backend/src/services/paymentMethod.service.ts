import crypto from 'crypto';
import { PaymentMethod as PrismaPaymentMethod, PaymentMethodType } from '@prisma/client';
import {
  ALL_PAYMENT_PROVIDERS,
  InitiateLinkPaymentMethodRequest,
  InitiateLinkPaymentMethodResponse,
  PaymentMethodDTO,
  VerifyLinkPaymentMethodRequest,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

const SANDBOX_OTP = '123456';
const SESSION_TTL_MS = 5 * 60 * 1000;

interface PendingLinkSession {
  userId: number;
  type: PaymentMethodType;
  providerCode: string;
  providerName: string;
  maskedAccount: string;
  accountHolder: string;
  expiresAt: number;
}

// Ephemeral in-memory OTP link sessions (raw accountNumber/nationalId are NEVER stored)
const pendingLinkSessions = new Map<string, PendingLinkSession>();

function normalizeAccountHolder(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

function maskAccountNumber(accountNumber: string): string {
  const digits = accountNumber.replace(/\D/g, '');
  const last4 = digits.slice(-4).padStart(4, '0');
  return `**** ${last4}`;
}

function cleanupExpiredSessions(): void {
  const now = Date.now();
  for (const [key, session] of pendingLinkSessions.entries()) {
    if (session.expiresAt <= now) {
      pendingLinkSessions.delete(key);
    }
  }
}

function mapPaymentMethod(record: PrismaPaymentMethod): PaymentMethodDTO {
  return {
    id: record.id,
    userId: record.userId,
    type: record.type,
    providerCode: record.providerCode,
    providerName: record.providerName,
    maskedAccount: record.maskedAccount,
    accountHolder: record.accountHolder,
    isDefault: record.isDefault,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listUserPaymentMethods(userId: number): Promise<PaymentMethodDTO[]> {
  const records = await prisma.paymentMethod.findMany({
    where: { userId, status: 'ACTIVE' },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
  return records.map(mapPaymentMethod);
}

export async function initiateLinkPaymentMethod(
  userId: number,
  input: InitiateLinkPaymentMethodRequest,
): Promise<InitiateLinkPaymentMethodResponse> {
  cleanupExpiredSessions();

  const provider = ALL_PAYMENT_PROVIDERS.find(
    (p) => p.code === input.providerCode && p.type === input.type,
  );
  if (!provider) {
    throw new AppError('Ngân hàng hoặc ví điện tử không được hỗ trợ', 400);
  }

  const maskedAccount = maskAccountNumber(input.accountNumber);
  const accountHolder = normalizeAccountHolder(input.accountHolder);
  const sessionId = `lnk_sess_${crypto.randomUUID()}`;

  pendingLinkSessions.set(sessionId, {
    userId,
    type: input.type as PaymentMethodType,
    providerCode: provider.code,
    providerName: provider.name,
    maskedAccount,
    accountHolder,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });

  return {
    sessionId,
    type: input.type,
    providerCode: provider.code,
    providerName: provider.name,
    maskedAccount,
    accountHolder,
    expiresInSeconds: SESSION_TTL_MS / 1000,
    sandboxOtpHint: SANDBOX_OTP,
  };
}

export async function verifyLinkPaymentMethod(
  userId: number,
  input: VerifyLinkPaymentMethodRequest,
): Promise<PaymentMethodDTO> {
  cleanupExpiredSessions();

  const session = pendingLinkSessions.get(input.sessionId);
  if (!session || session.userId !== userId) {
    throw new AppError('Phiên xác thực OTP không tồn tại hoặc đã hết hạn', 400);
  }
  if (session.expiresAt <= Date.now()) {
    pendingLinkSessions.delete(input.sessionId);
    throw new AppError('Mã OTP đã hết hạn. Vui lòng yêu cầu liên kết lại.', 400);
  }
  if (input.otp !== SANDBOX_OTP) {
    throw new AppError('Mã OTP không chính xác (Mã test Sandbox: 123456)', 400);
  }

  const linkToken = `tok_${session.providerCode.toLowerCase()}_${crypto.randomUUID().replace(/-/g, '')}`;

  const created = await prisma.$transaction(async (tx) => {
    const activeCount = await tx.paymentMethod.count({
      where: { userId, status: 'ACTIVE' },
    });

    return tx.paymentMethod.create({
      data: {
        userId,
        type: session.type,
        providerCode: session.providerCode,
        providerName: session.providerName,
        maskedAccount: session.maskedAccount,
        accountHolder: session.accountHolder,
        linkToken,
        isDefault: activeCount === 0,
        status: 'ACTIVE',
      },
    });
  });

  pendingLinkSessions.delete(input.sessionId);
  return mapPaymentMethod(created);
}

export async function setDefaultPaymentMethod(
  userId: number,
  methodId: number,
): Promise<PaymentMethodDTO> {
  if (!Number.isInteger(methodId) || methodId <= 0) {
    throw new AppError('ID phương thức thanh toán không hợp lệ', 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const target = await tx.paymentMethod.findFirst({
      where: { id: methodId, userId, status: 'ACTIVE' },
    });
    if (!target) {
      throw new AppError('Không tìm thấy phương thức thanh toán', 404);
    }

    await tx.paymentMethod.updateMany({
      where: { userId, status: 'ACTIVE', isDefault: true },
      data: { isDefault: false },
    });

    return tx.paymentMethod.update({
      where: { id: target.id },
      data: { isDefault: true },
    });
  });

  return mapPaymentMethod(updated);
}

export async function deletePaymentMethod(
  userId: number,
  methodId: number,
): Promise<{ deletedId: number }> {
  if (!Number.isInteger(methodId) || methodId <= 0) {
    throw new AppError('ID phương thức thanh toán không hợp lệ', 400);
  }

  await prisma.$transaction(async (tx) => {
    const target = await tx.paymentMethod.findFirst({
      where: { id: methodId, userId, status: 'ACTIVE' },
    });
    if (!target) {
      throw new AppError('Không tìm thấy phương thức thanh toán', 404);
    }

    await tx.paymentMethod.update({
      where: { id: target.id },
      data: { status: 'INACTIVE', isDefault: false },
    });

    if (target.isDefault) {
      const nextActive = await tx.paymentMethod.findFirst({
        where: { userId, status: 'ACTIVE' },
        orderBy: { createdAt: 'desc' },
      });
      if (nextActive) {
        await tx.paymentMethod.update({
          where: { id: nextActive.id },
          data: { isDefault: true },
        });
      }
    }
  });

  return { deletedId: methodId };
}
