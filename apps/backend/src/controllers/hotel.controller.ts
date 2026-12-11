import { NextFunction, Request, Response } from 'express';
import * as hotelService from '../services/hotel.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getHotels(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await hotelService.listHotels({
      search: req.query.search as string | undefined,
      city: req.query.city as string | undefined,
      minPrice: req.query.minPrice ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice ? Number(req.query.maxPrice) : undefined,
      starRating: req.query.starRating ? Number(req.query.starRating) : undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 10,
    });
    sendSuccess(res, data, 'Lấy danh sách khách sạn thành công');
  } catch (err) {
    next(err);
  }
}

export async function getHotelDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const hotelId = Number(req.params.id);
    const data = await hotelService.getHotelById(hotelId);
    sendSuccess(res, data, 'Lấy chi tiết khách sạn thành công');
  } catch (err) {
    next(err);
  }
}
