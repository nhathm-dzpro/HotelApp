import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { BookingStatus as PrismaBookingStatus, Role, User as PrismaUser } from '@prisma/client';
import {
  AuthResponse,
  ChangePasswordRequest,
  DeleteAccountRequest,
  LoginInput,
  RegisterInput,
  UpdateProfileRequest,
  UploadKycInput,
  UploadKycResponse,
  User,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';
import { comparePassword, hashPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';

function mapUser(record: PrismaUser): User {
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
    role: record.role,
    dateOfBirth: record.dateOfBirth ? record.dateOfBirth.toISOString().slice(0, 10) : null,
    cccdNumber: record.cccdNumber ?? null,
    kycStatus: record.kycStatus === 'VERIFIED' ? 'VERIFIED' : 'UNVERIFIED',
    kycVerifiedAt: record.kycVerifiedAt ? record.kycVerifiedAt.toISOString() : null,
    createdAt: record.createdAt.toISOString(),
  };
}

function parseAndCalculateExactAge(dobIso: string): { date: Date; age: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobIso);
  if (!match) {
    throw new AppError('Ngày sinh không hợp lệ (định dạng YYYY-MM-DD)', 400);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new AppError('Ngày sinh không tồn tại trên lịch', 400);
  }

  const now = new Date();
  let age = now.getFullYear() - year;
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }

  if (age < 0 || age > 130) {
    throw new AppError('Ngày sinh không hợp lệ', 400);
  }

  return { date: parsed, age };
}

export async function saveKycImage(input: UploadKycInput): Promise<UploadKycResponse> {
  let rawBase64 = input.imageBase64.trim();
  let detectedMime = input.mimeType ?? 'image/jpeg';

  const dataUriMatch = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(rawBase64);
  if (dataUriMatch) {
    detectedMime = dataUriMatch[1];
    rawBase64 = dataUriMatch[2];
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.length < 32) {
    throw new AppError('Dữ liệu ảnh CCCD không hợp lệ', 400);
  }
  if (buffer.length > 10 * 1024 * 1024) {
    throw new AppError('Dung lượng ảnh CCCD tối đa 10MB', 400);
  }

  const ext =
    detectedMime.includes('png') ? 'png' : detectedMime.includes('webp') ? 'webp' : 'jpg';
  const kycDir = path.resolve(process.cwd(), 'uploads', 'kyc');
  await fs.mkdir(kycDir, { recursive: true });

  const fileName = `kyc_${input.side}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  await fs.writeFile(path.join(kycDir, fileName), buffer);

  return {
    url: `/uploads/kyc/${fileName}`,
    side: input.side,
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const { date: dobDate, age } = parseAndCalculateExactAge(input.dateOfBirth);
  if (age < 18) {
    throw new AppError('Bạn phải đủ 18 tuổi trở lên để đăng ký tài khoản', 400);
  }

  const frontUrl = input.cccdFrontUrl?.trim();
  const backUrl = input.cccdBackUrl?.trim();
  if (!frontUrl || !backUrl) {
    throw new AppError('Vui lòng tải lên đầy đủ ảnh CCCD mặt trước và mặt sau', 400);
  }

  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    throw new AppError('Email đã được sử dụng', 409);
  }

  const hashedPassword = await hashPassword(input.password);
  const now = new Date();
  const created = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      password: hashedPassword,
      phone: input.phone || null,
      role: Role.customer,
      dateOfBirth: dobDate,
      cccdNumber: input.cccdNumber?.trim() || null,
      cccdFrontUrl: frontUrl,
      cccdBackUrl: backUrl,
      kycStatus: 'VERIFIED',
      kycVerifiedAt: now,
    },
  });

  const user = mapUser(created);
  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { user, accessToken };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const record = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (!record) {
    throw new AppError('Email hoặc mật khẩu không đúng', 401);
  }
  if (record.deletedAt) {
    throw new AppError('Tài khoản này đã bị xóa hoặc vô hiệu hóa', 403);
  }

  const isValid = await comparePassword(input.password, record.password);
  if (!isValid) {
    throw new AppError('Email hoặc mật khẩu không đúng', 401);
  }

  const user = mapUser(record);
  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { user, accessToken };
}

export async function getUserById(userId: number): Promise<User> {
  const record = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
  });
  if (!record) {
    throw new AppError('Tài khoản không tồn tại hoặc đã bị xóa', 401);
  }
  return mapUser(record);
}

export async function updateUserProfile(
  userId: number,
  input: UpdateProfileRequest,
): Promise<User> {
  const existing = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError('Tài khoản không tồn tại hoặc đã bị xóa', 404);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      fullName: input.fullName,
      phone: input.phone ? input.phone : null,
    },
  });
  return mapUser(updated);
}

export async function changePassword(
  userId: number,
  input: ChangePasswordRequest,
): Promise<{ updated: boolean }> {
  const record = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
  });
  if (!record) {
    throw new AppError('Tài khoản không tồn tại hoặc đã bị xóa', 404);
  }

  const isCurrentValid = await comparePassword(input.currentPassword, record.password);
  if (!isCurrentValid) {
    throw new AppError('Mật khẩu hiện tại không chính xác', 400);
  }

  const isSameAsOld = await comparePassword(input.newPassword, record.password);
  if (isSameAsOld) {
    throw new AppError('Mật khẩu mới phải khác mật khẩu hiện tại', 400);
  }

  const newHashedPassword = await hashPassword(input.newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: { password: newHashedPassword },
  });

  return { updated: true };
}

export async function deleteAccount(
  userId: number,
  input: DeleteAccountRequest,
): Promise<{ deleted: boolean }> {
  const record = await prisma.user.findFirst({
    where: { id: userId, deletedAt: null },
  });
  if (!record) {
    throw new AppError('Tài khoản không tồn tại hoặc đã bị xóa', 404);
  }

  const isPasswordValid = await comparePassword(input.password, record.password);
  if (!isPasswordValid) {
    throw new AppError('Mật khẩu hiện tại không chính xác', 400);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayStartUtc = new Date(`${todayIso}T00:00:00.000Z`);
  const anonymizedPassword = await hashPassword(crypto.randomUUID());
  const kycUrlsToRemove = [record.cccdFrontUrl, record.cccdBackUrl];

  await prisma.$transaction(async (tx) => {
    // 1. Block deletion if there are active upcoming/in-progress bookings not yet checked out
    const activeBookingsCount = await tx.booking.count({
      where: {
        userId,
        status: {
          in: [PrismaBookingStatus.pending, PrismaBookingStatus.confirmed],
        },
        checkOut: {
          gte: todayStartUtc,
        },
      },
    });

    if (activeBookingsCount > 0) {
      throw new AppError(
        'Vui lòng hoàn tất hoặc hủy các đơn đặt phòng đang hoạt động trước khi xóa tài khoản',
        400,
      );
    }

    // 2. Deactivate all linked bank / e-wallet payment methods
    await tx.paymentMethod.updateMany({
      where: { userId },
      data: {
        status: 'INACTIVE',
        isDefault: false,
      },
    });

    // 3. Soft-delete & wipe all user PII while preserving Booking, Payment, PaymentAttempt, Refund, Review
    const anonymizedEmail = `deleted_${userId}_${Date.now()}@deleted.local`;
    await tx.user.update({
      where: { id: userId },
      data: {
        fullName: 'Người dùng đã xóa',
        email: anonymizedEmail,
        password: anonymizedPassword,
        phone: null,
        dateOfBirth: null,
        cccdNumber: null,
        cccdFrontUrl: null,
        cccdBackUrl: null,
        kycStatus: 'UNVERIFIED',
        kycVerifiedAt: null,
        deletedAt: new Date(),
      },
    });
  });

  // 4. Remove physical CCCD files on disk after DB transaction commits
  const kycDir = path.resolve(process.cwd(), 'uploads', 'kyc');
  for (const url of kycUrlsToRemove) {
    if (!url || !url.startsWith('/uploads/kyc/')) continue;
    const fileName = path.basename(url);
    const fullPath = path.resolve(kycDir, fileName);
    if (!fullPath.startsWith(kycDir)) continue;
    try {
      await fs.unlink(fullPath);
    } catch {
      // Ignore if file already removed or does not exist
    }
  }

  return { deleted: true };
}
