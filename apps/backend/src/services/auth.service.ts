import { Role, User as PrismaUser } from '@prisma/client';
import {
  AuthResponse,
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
  const record = await prisma.user.findUnique({
    where: { id: userId },
  });
  if (!record) {
    throw new AppError('Không tìm thấy người dùng', 404);
  }
  return mapUser(record);
}

export async function updateUserProfile(
  userId: number,
  input: UpdateProfileRequest,
): Promise<User> {
  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      fullName: input.fullName,
      phone: input.phone ? input.phone : null,
    },
  });
  return mapUser(updated);
}
