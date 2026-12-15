import { NextFunction, Request, Response } from 'express';
import * as bookingService from '../services/booking.service';
import { sendSuccess } from '../utils/apiResponse';

export async function createBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await bookingService.createBooking(userId, req.body);
    sendSuccess(res, data, 'Đặt phòng thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function getMyBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const status = req.query.status as string | undefined;
    const data = await bookingService.listUserBookings(userId, status);
    sendSuccess(res, data, 'Lấy danh sách đặt phòng thành công');
  } catch (err) {
    next(err);
  }
}

export async function getMyBookingPaymentStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const bookingId = Number(req.params.id);
    const data = await bookingService.getBookingPaymentStatus(userId, bookingId);
    sendSuccess(res, data, 'Lấy trạng thái thanh toán thành công');
  } catch (err) {
    next(err);
  }
}

export async function cancelMyBooking(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const bookingId = Number(req.params.id);
    const data = await bookingService.cancelBooking(userId, bookingId);
    sendSuccess(res, data, 'Hủy đặt phòng thành công');
  } catch (err) {
    next(err);
  }
}
