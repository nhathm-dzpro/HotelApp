import { z } from 'zod';

export const adminUpdateBookingStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'completed', 'cancelled']),
});

export const adminHotelSchema = z.object({
  name: z.string().trim().min(2, 'Tên khách sạn phải có ít nhất 2 ký tự').max(150),
  city: z.string().trim().min(2, 'Thành phố phải có ít nhất 2 ký tự').max(100),
  address: z.string().trim().min(4, 'Địa chỉ phải có ít nhất 4 ký tự').max(500),
  description: z.string().trim().max(3000).optional().or(z.literal('')),
  rating: z.coerce.number().min(0).max(5).optional().default(4.5),
  thumbnailUrl: z
    .string()
    .trim()
    .url('URL ảnh bìa không hợp lệ')
    .max(255)
    .optional()
    .or(z.literal('')),
});

export const adminRoomSchema = z.object({
  roomType: z.string().trim().min(2, 'Tên loại phòng phải có ít nhất 2 ký tự').max(100),
  price: z.coerce.number().positive('Giá phòng phải lớn hơn 0'),
  capacity: z.coerce.number().int().min(1, 'Sức chứa tối thiểu là 1').max(20),
  quantity: z.coerce.number().int().min(1, 'Số lượng phòng tối thiểu là 1').max(500),
  imageUrl: z
    .string()
    .trim()
    .url('URL ảnh phòng không hợp lệ')
    .max(255)
    .optional()
    .or(z.literal('')),
});

export const adminCreateUserSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100).optional(),
    name: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100).optional(),
    email: z.string().trim().email('Email không hợp lệ').toLowerCase(),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{9,15}$/, 'Số điện thoại không hợp lệ')
      .optional()
      .or(z.literal('')),
    password: z.string().min(6, 'Mật khẩu phải có ít nhất 6 ký tự').max(100),
    role: z.preprocess(
      (v) => (typeof v === 'string' ? v.trim().toLowerCase() : v),
      z.enum(['customer', 'admin']),
    ),
  })
  .refine((data) => Boolean((data.fullName ?? data.name)?.trim()), {
    message: 'Vui lòng nhập họ tên',
    path: ['fullName'],
  });

export const adminUpdateUserSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{9,15}$/, 'Số điện thoại không hợp lệ')
    .optional()
    .or(z.literal('')),
  role: z.enum(['customer', 'admin']),
});

export const adminPaymentConfigSchema = z.object({
  bankId: z.string().trim().min(2, 'Vui lòng chọn ngân hàng').max(20),
  accountNumber: z
    .string()
    .trim()
    .regex(/^[0-9A-Za-z]{4,30}$/, 'Số tài khoản không hợp lệ (4–30 ký tự)'),
  accountName: z.string().trim().min(2, 'Vui lòng nhập tên chủ tài khoản').max(150),
});

export type AdminUpdateBookingStatusRequest = z.infer<typeof adminUpdateBookingStatusSchema>;
export type AdminHotelRequest = z.infer<typeof adminHotelSchema>;
export type AdminRoomRequest = z.infer<typeof adminRoomSchema>;
export type AdminCreateUserRequest = z.infer<typeof adminCreateUserSchema>;
export type AdminUpdateUserRequest = z.infer<typeof adminUpdateUserSchema>;
export type AdminPaymentConfigRequest = z.infer<typeof adminPaymentConfigSchema>;
