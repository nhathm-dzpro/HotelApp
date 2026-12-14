import { z } from 'zod';

const isoDateOrDateTimeRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?)?$/;

function getTodayUtcDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const createBookingSchema = z
  .object({
    roomId: z.number().int().positive('roomId không hợp lệ'),
    bookingType: z.enum(['OVERNIGHT', 'HOURLY']).optional().default('OVERNIGHT'),
    checkIn: z
      .string()
      .regex(isoDateOrDateTimeRegex, 'Ngày/giờ nhận phòng không đúng định dạng ISO'),
    checkOut: z
      .string()
      .regex(isoDateOrDateTimeRegex, 'Ngày/giờ trả phòng không đúng định dạng ISO')
      .optional(),
    durationHours: z
      .number()
      .int()
      .min(1, 'Thời lượng thuê theo giờ tối thiểu là 1 giờ')
      .max(6, 'Thời lượng thuê theo giờ tối đa là 6 giờ')
      .optional(),
    guests: z.number().int().min(1, 'Số khách tối thiểu là 1').max(20, 'Số khách tối đa là 20'),
    specialRequests: z.string().trim().max(500).optional(),
    paymentMethod: z.string().trim().min(2).max(50).optional().default('VNPAY'),
  })
  .refine((data) => data.checkIn.slice(0, 10) >= getTodayUtcDateString(), {
    message: 'Ngày nhận phòng không được nằm trong quá khứ',
    path: ['checkIn'],
  })
  .refine(
    (data) => {
      if (data.bookingType === 'HOURLY') {
        return data.durationHours !== undefined && data.durationHours >= 1 && data.durationHours <= 6;
      }
      return Boolean(data.checkOut && data.checkOut > data.checkIn);
    },
    {
      message:
        'Vui lòng chọn thời lượng 1–6 giờ (thuê theo giờ) hoặc ngày trả phòng sau ngày nhận phòng',
      path: ['checkOut'],
    },
  );

export type CreateBookingRequest = z.infer<typeof createBookingSchema>;
export type CreateBookingInput = CreateBookingRequest;
