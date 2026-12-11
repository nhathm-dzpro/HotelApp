import { Response } from 'express';
import { ApiResponse } from '@hotel-booking/shared';

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Thành công',
  statusCode = 200,
): Response<ApiResponse<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendError(
  res: Response,
  message = 'Đã xảy ra lỗi',
  statusCode = 500,
  errors?: Record<string, string[]> | string[],
): Response<ApiResponse> {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}
