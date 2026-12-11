import { NextFunction, Request, Response } from 'express';
import * as hotelService from '../services/hotel.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getDestinations(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await hotelService.listDestinations();
    sendSuccess(res, data, 'Lấy danh sách điểm đến nổi bật thành công');
  } catch (err) {
    next(err);
  }
}
