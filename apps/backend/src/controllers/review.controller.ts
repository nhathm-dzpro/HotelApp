import { NextFunction, Request, Response } from 'express';
import * as reviewService from '../services/review.service';
import { sendSuccess } from '../utils/apiResponse';

export async function createReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.user!.userId;
    const data = await reviewService.createReview(userId, req.body);
    sendSuccess(res, data, 'Gửi đánh giá thành công', 201);
  } catch (err) {
    next(err);
  }
}
