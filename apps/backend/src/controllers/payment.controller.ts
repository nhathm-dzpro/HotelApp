import { NextFunction, Request, Response } from 'express';
import * as paymentService from '../services/payment.service';
import { sendSuccess } from '../utils/apiResponse';

export async function createPaymentUrl(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.ip) || '127.0.0.1';
    const headerIdempotencyKey = req.header('Idempotency-Key') ?? undefined;

    const data = await paymentService.createPaymentUrl(
      userId,
      req.body,
      clientIp,
      headerIdempotencyKey,
    );
    sendSuccess(
      res,
      data,
      data.isIdempotentReplay
        ? 'Trả về giao dịch đã khởi tạo trước đó (Idempotent)'
        : 'Khởi tạo giao dịch thanh toán thành công',
      data.isIdempotentReplay ? 200 : 201,
    );
  } catch (err) {
    next(err);
  }
}

export async function confirmPayment(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await paymentService.confirmPayment(userId, req.body);
    sendSuccess(
      res,
      data,
      req.body.success === false ? 'Đã hủy giao dịch thanh toán' : 'Xác nhận thanh toán thành công',
    );
  } catch (err) {
    next(err);
  }
}

export async function getVietQr(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const bookingId = Number(req.params.bookingId);
    const data = await paymentService.getVietQrForBooking(userId, bookingId);
    sendSuccess(res, data, 'Sinh mã VietQR thanh toán thành công');
  } catch (err) {
    next(err);
  }
}

export async function sepayWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.header('Authorization');
    const result = await paymentService.handleSepayWebhook(authHeader, req.body ?? {});
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function vnpayReturn(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await paymentService.handleVnpayReturn(req.query as Record<string, unknown>);
    sendSuccess(
      res,
      data,
      data.responseCode === '00' ? 'Thanh toán VNPay thành công' : 'Thanh toán VNPay không thành công',
    );
  } catch (err) {
    next(err);
  }
}
