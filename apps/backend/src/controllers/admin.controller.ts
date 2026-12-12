import { NextFunction, Request, Response } from 'express';
import * as adminService from '../services/admin.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getDashboard(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.getAdminDashboard();
    sendSuccess(res, data, 'Lấy dữ liệu thống kê Dashboard thành công');
  } catch (err) {
    next(err);
  }
}
