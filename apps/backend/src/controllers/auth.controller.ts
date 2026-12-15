import { NextFunction, Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.registerUser(req.body);
    sendSuccess(res, result, 'Đăng ký & xác thực eKYC thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function uploadKyc(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.saveKycImage(req.body);
    sendSuccess(res, result, 'Tải ảnh CCCD thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await authService.loginUser(req.body);
    sendSuccess(res, result, 'Đăng nhập thành công');
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await authService.getUserById(req.user!.userId);
    sendSuccess(res, user, 'Lấy thông tin tài khoản thành công');
  } catch (err) {
    next(err);
  }
}
