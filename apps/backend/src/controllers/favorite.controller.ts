import { NextFunction, Request, Response } from 'express';
import * as favoriteService from '../services/favorite.service';
import { sendSuccess } from '../utils/apiResponse';

export async function toggleFavorite(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const hotelId = Number(req.params.hotelId);
    const data = await favoriteService.toggleFavorite(userId, hotelId);
    sendSuccess(
      res,
      data,
      data.isFavorite ? 'Đã thêm vào danh sách yêu thích' : 'Đã xóa khỏi danh sách yêu thích',
    );
  } catch (err) {
    next(err);
  }
}

export async function getMyFavorites(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await favoriteService.listUserFavorites(userId);
    sendSuccess(res, data, 'Lấy danh sách khách sạn yêu thích thành công');
  } catch (err) {
    next(err);
  }
}
