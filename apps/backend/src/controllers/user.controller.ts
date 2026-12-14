import { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const user = await authService.getUserById(userId);
    sendSuccess(res, user, 'Lấy thông tin tài khoản thành công');
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const user = await authService.updateUserProfile(userId, req.body);
    sendSuccess(res, user, 'Cập nhật thông tin cá nhân thành công');
  } catch (err) {
    next(err);
  }
}

export async function changePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const result = await authService.changePassword(userId, req.body);
    sendSuccess(res, result, 'Đổi mật khẩu thành công');
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const result = await authService.deleteAccount(userId, req.body);
    sendSuccess(res, result, 'Tài khoản của bạn đã được xóa thành công');
  } catch (err) {
    next(err);
  }
}
