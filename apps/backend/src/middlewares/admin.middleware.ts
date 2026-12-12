import { NextFunction, Request, Response } from 'express';
import { USER_ROLES } from '@hotel-booking/shared';
import { sendError } from '../utils/apiResponse';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    sendError(res, 'Thiếu thông tin xác thực', 401);
    return;
  }

  if (req.user.role !== USER_ROLES.ADMIN) {
    sendError(res, 'Bạn không có quyền truy cập khu vực quản trị', 403);
    return;
  }

  next();
}
