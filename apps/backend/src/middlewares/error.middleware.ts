import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { sendError } from '../utils/apiResponse';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly errors?: Record<string, string[]> | string[];

  constructor(
    message: string,
    statusCode = 400,
    errors?: Record<string, string[]> | string[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function notFoundMiddleware(req: Request, res: Response): void {
  sendError(res, `Không tìm thấy đường dẫn: ${req.method} ${req.originalUrl}`, 404);
}

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.errors);
    return;
  }

  if (err instanceof ZodError) {
    const fieldErrors = err.flatten().fieldErrors as Record<string, string[]>;
    sendError(res, 'Dữ liệu đầu vào không hợp lệ', 400, fieldErrors);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      sendError(res, 'Dữ liệu đã tồn tại (trùng khóa duy nhất)', 409);
      return;
    }
    if (err.code === 'P2025') {
      sendError(res, 'Không tìm thấy bản ghi yêu cầu', 404);
      return;
    }
    if (err.code === 'P2003') {
      sendError(res, 'Dữ liệu tham chiếu không hợp lệ', 400);
      return;
    }
  }

  if (err instanceof SyntaxError && 'body' in err) {
    sendError(res, 'JSON body không hợp lệ', 400);
    return;
  }

  console.error('[ERROR]', err);
  sendError(res, 'Lỗi máy chủ nội bộ', 500);
}
