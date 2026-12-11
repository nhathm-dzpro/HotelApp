import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createBookingSchema = z
  .object({
    roomId: z.number().int().positive('roomId không hợp lệ'),
    checkIn: z.string().regex(isoDateRegex, 'Ngày nhận phòng phải có định dạng YYYY-MM-DD'),
    checkOut: z.string().regex(isoDateRegex, 'Ngày trả phòng phải có định dạng YYYY-MM-DD'),
    guestsCount: z.number().int().min(1, 'Số khách tối thiểu là 1').max(20, 'Số khách tối đa là 20'),
    paymentMethod: z.string().trim().min(2).max(50).optional().default('cash'),
  })
  .refine((data) => new Date(data.checkOut) > new Date(data.checkIn), {
    message: 'Ngày trả phòng phải sau ngày nhận phòng',
    path: ['checkOut'],
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
