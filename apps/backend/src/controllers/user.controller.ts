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
