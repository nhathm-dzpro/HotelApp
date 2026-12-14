import crypto from 'crypto';
import { BookingStatus as PrismaBookingStatus, Role, User as PrismaUser } from '@prisma/client';
import {
  AuthResponse,
  ChangePasswordRequest,
  DeleteAccountRequest,
  LoginInput,
  RegisterInput,
  UpdateProfileRequest,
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
    createdAt: record.createdAt.toISOString(),
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    throw new AppError('Email đã được sử dụng', 409);
  }

  const hashedPassword = await hashPassword(input.password);
  const created = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      password: hashedPassword,
      phone: input.phone || null,
      role: Role.customer,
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

    // 3. Soft-delete & anonymize user to preserve financial/booking/review referential integrity
    const anonymizedEmail = `deleted_${userId}_${Date.now()}@deleted.local`;
    await tx.user.update({
      where: { id: userId },
      data: {
        deletedAt: new Date(),
        email: anonymizedEmail,
        phone: null,
        fullName: 'Tài khoản đã xóa',
        password: anonymizedPassword,
      },
    });
  });

  return { deleted: true };
}
