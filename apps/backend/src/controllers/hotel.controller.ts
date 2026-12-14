import { NextFunction, Request, Response } from 'express';
import * as hotelService from '../services/hotel.service';
import { sendSuccess } from '../utils/apiResponse';

export async function getHotels(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sortByQuery = req.query.sortBy as string | undefined;
    const sortBy =
      sortByQuery === 'price_asc' || sortByQuery === 'price_desc' || sortByQuery === 'rating'
        ? sortByQuery
        : undefined;

    const bookingTypeRaw = (req.query.bookingType as string | undefined)?.toUpperCase();
    const bookingType =
      bookingTypeRaw === 'HOURLY' || bookingTypeRaw === 'OVERNIGHT'
        ? bookingTypeRaw
        : undefined;

    const data = await hotelService.listHotels({
      keyword: (req.query.keyword as string | undefined) ?? (req.query.search as string | undefined),
      city: req.query.city as string | undefined,
      minRating: req.query.minRating !== undefined ? Number(req.query.minRating) : undefined,
      minPrice: req.query.minPrice !== undefined ? Number(req.query.minPrice) : undefined,
      maxPrice: req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : undefined,
      bookingType,
      sortBy,
      page: req.query.page !== undefined ? Number(req.query.page) : 1,
      limit: req.query.limit !== undefined ? Number(req.query.limit) : 10,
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
