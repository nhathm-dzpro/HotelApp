import { z } from 'zod';

export const createReviewSchema = z.object({
  bookingId: z.number().int().positive('bookingId không hợp lệ'),
  hotelId: z.number().int().positive('hotelId không hợp lệ'),
  rating: z
    .number()
    .int()
    .min(1, 'Số sao tối thiểu là 1')
    .max(5, 'Số sao tối đa là 5'),
  comment: z
    .string()
    .trim()
    .min(3, 'Nhận xét phải có ít nhất 3 ký tự')
    .max(1000, 'Nhận xét tối đa 1000 ký tự'),
});

export type CreateReviewRequest = z.infer<typeof createReviewSchema>;
