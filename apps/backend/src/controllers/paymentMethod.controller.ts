import { NextFunction, Request, Response } from 'express';
import * as paymentMethodService from '../services/paymentMethod.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getPaymentMethods(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await paymentMethodService.listUserPaymentMethods(req.user!.userId);
    sendSuccess(res, data, 'Lấy danh sách tài khoản liên kết thành công');
  } catch (err) {
    next(err);
  }
}

export async function initiateLink(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await paymentMethodService.initiateLinkPaymentMethod(req.user!.userId, req.body);
    sendSuccess(res, data, 'Đã gửi mã OTP xác thực liên kết', 201);
  } catch (err) {
    next(err);
  }
}

export async function verifyLink(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await paymentMethodService.verifyLinkPaymentMethod(req.user!.userId, req.body);
    sendSuccess(res, data, 'Liên kết tài khoản thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function setDefault(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await paymentMethodService.setDefaultPaymentMethod(
      req.user!.userId,
      Number(req.params.id),
    );
    sendSuccess(res, data, 'Đã đặt làm phương thức thanh toán mặc định');
  } catch (err) {
    next(err);
  }
}

export async function removePaymentMethod(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await paymentMethodService.deletePaymentMethod(
      req.user!.userId,
      Number(req.params.id),
    );
    sendSuccess(res, data, 'Đã hủy liên kết tài khoản');
  } catch (err) {
    next(err);
  }
}
