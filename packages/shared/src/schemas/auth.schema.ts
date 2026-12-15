import { z } from 'zod';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100),
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{9,15}$/, 'Số điện thoại không hợp lệ')
    .optional()
    .or(z.literal('')),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh không hợp lệ (định dạng YYYY-MM-DD)'),
  cccdNumber: z
    .string()
    .trim()
    .regex(/^[0-9]{12}$/, 'Số CCCD phải gồm đúng 12 chữ số')
    .optional()
    .or(z.literal('')),
  cccdFrontUrl: z
    .string()
    .trim()
    .min(5, 'Vui lòng tải lên ảnh CCCD mặt trước'),
  cccdBackUrl: z
    .string()
    .trim()
    .min(5, 'Vui lòng tải lên ảnh CCCD mặt sau'),
});

export const uploadKycSchema = z.object({
  side: z.enum(['front', 'back']),
  imageBase64: z.string().min(20, 'Dữ liệu ảnh CCCD không hợp lệ'),
  mimeType: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{9,15}$/, 'Số điện thoại không hợp lệ')
    .optional()
    .or(z.literal('')),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z.string().min(6, 'Mật khẩu mới phải có ít nhất 6 ký tự').max(100),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['newPassword'],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Xác nhận mật khẩu mới không khớp',
    path: ['confirmPassword'],
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại để xác nhận'),
  reason: z.string().trim().max(300).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type UploadKycInput = z.infer<typeof uploadKycSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileRequest = z.infer<typeof updateProfileSchema>;
export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;
export type DeleteAccountRequest = z.infer<typeof deleteAccountSchema>;
