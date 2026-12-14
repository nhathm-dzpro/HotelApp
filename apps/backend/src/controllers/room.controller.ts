import { NextFunction, Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getRoomBookedSlots(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const roomId = Number(req.params.roomId);
    const dateParam =
      typeof req.query.date === 'string' && req.query.date.trim()
        ? req.query.date.trim()
        : new Date().toISOString().slice(0, 10);

    const slots = await bookingService.getRoomBookedSlots(roomId, dateParam);
    sendSuccess(res, slots, 'Lấy danh sách khung giờ đã đặt thành công');
  } catch (err) {
    next(err);
  }
}
