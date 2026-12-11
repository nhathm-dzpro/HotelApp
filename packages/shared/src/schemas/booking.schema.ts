import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const createBookingSchema = z
  .object({
    hotelId: z.number().int().positive('hotelId không hợp lệ'),
    roomId: z.number().int().positive('roomId không hợp lệ'),
    checkInDate: z.string().regex(isoDateRegex, 'Ngày nhận phòng phải có định dạng YYYY-MM-DD'),
    checkOutDate: z.string().regex(isoDateRegex, 'Ngày trả phòng phải có định dạng YYYY-MM-DD'),
    guests: z.number().int().min(1, 'Số khách tối thiểu là 1').max(20, 'Số khách tối đa là 20'),
    specialRequests: z.string().max(500).optional(),
  })
  .refine((data) => new Date(data.checkOutDate) > new Date(data.checkInDate), {
    message: 'Ngày trả phòng phải sau ngày nhận phòng',
    path: ['checkOutDate'],
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
