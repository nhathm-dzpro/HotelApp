import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { AuthResponse, LoginInput, RegisterInput, USER_ROLES, User } from '@hotel-booking/shared';
import { dbPool } from '../config/db';
import { AppError } from '../middlewares/error.middleware';
import { comparePassword, hashPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';

interface UserRow extends RowDataPacket {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  phone: string | null;
  avatar_url: string | null;
  role: User['role'];
  created_at: Date;
  updated_at: Date;
}

function mapUserRow(row: UserRow): User {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    role: row.role,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const [existing] = await dbPool.query<UserRow[]>(
    'SELECT id FROM users WHERE email = ? LIMIT 1',
    [input.email],
  );
  if (existing.length > 0) {
    throw new AppError('Email đã được sử dụng', 409);
  }

  const passwordHash = await hashPassword(input.password);
  const [result] = await dbPool.query<ResultSetHeader>(
    'INSERT INTO users (full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
    [input.fullName, input.email, passwordHash, input.phone || null, USER_ROLES.CUSTOMER],
  );

  const [rows] = await dbPool.query<UserRow[]>(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [result.insertId],
  );
  const user = mapUserRow(rows[0]);
  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { user, accessToken };
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const [rows] = await dbPool.query<UserRow[]>(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [input.email],
  );
  if (rows.length === 0) {
    throw new AppError('Email hoặc mật khẩu không đúng', 401);
  }

  const row = rows[0];
  const isValid = await comparePassword(input.password, row.password_hash);
  if (!isValid) {
    throw new AppError('Email hoặc mật khẩu không đúng', 401);
  }

  const user = mapUserRow(row);
  const accessToken = signAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { user, accessToken };
}

export async function getUserById(userId: number): Promise<User> {
  const [rows] = await dbPool.query<UserRow[]>(
    'SELECT * FROM users WHERE id = ? LIMIT 1',
    [userId],
  );
  if (rows.length === 0) {
    throw new AppError('Không tìm thấy người dùng', 404);
  }
  return mapUserRow(rows[0]);
}
