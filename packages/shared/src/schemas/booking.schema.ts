import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

function getTodayUtcDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const createBookingSchema = z
  .object({
    roomId: z.number().int().positive('roomId không hợp lệ'),
    checkIn: z.string().regex(isoDateRegex, 'Ngày nhận phòng phải có định dạng YYYY-MM-DD'),
    checkOut: z.string().regex(isoDateRegex, 'Ngày trả phòng phải có định dạng YYYY-MM-DD'),
    guests: z.number().int().min(1, 'Số khách tối thiểu là 1').max(20, 'Số khách tối đa là 20'),
    specialRequests: z.string().trim().max(500).optional(),
    paymentMethod: z.string().trim().min(2).max(50).optional().default('cash'),
  })
  .refine((data) => data.checkIn >= getTodayUtcDateString(), {
    message: 'Ngày nhận phòng không được nằm trong quá khứ',
    path: ['checkIn'],
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: 'Ngày trả phòng phải sau ngày nhận phòng',
    path: ['checkOut'],
  });

export type CreateBookingRequest = z.infer<typeof createBookingSchema>;
export type CreateBookingInput = CreateBookingRequest;
