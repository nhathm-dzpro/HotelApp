import { NextFunction, Request, Response } from 'express';
import * as notificationService from '../services/notification.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getMyNotifications(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await notificationService.listUserNotifications(userId);
    sendSuccess(res, data, 'Lấy danh sách thông báo thành công');
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await notificationService.markAllNotificationsRead(userId);
    sendSuccess(res, data, 'Đã đánh dấu tất cả thông báo là đã đọc');
  } catch (err) {
    next(err);
  }
}
