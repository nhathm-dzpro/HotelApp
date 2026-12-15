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

// Bookings
export async function getBookings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.listAdminBookings({
      status: req.query.status as string | undefined,
      search: req.query.search as string | undefined,
      page: req.query.page !== undefined ? Number(req.query.page) : 1,
      limit: req.query.limit !== undefined ? Number(req.query.limit) : 10,
    });
    sendSuccess(res, data, 'Lấy danh sách đơn đặt phòng thành công');
  } catch (err) {
    next(err);
  }
}

export async function updateBookingStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.updateAdminBookingStatus(Number(req.params.id), req.body);
    sendSuccess(res, data, 'Cập nhật trạng thái đơn đặt phòng thành công');
  } catch (err) {
    next(err);
  }
}

export async function getPendingPayments(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.listAdminPendingPayments();
    sendSuccess(res, data, 'Lấy danh sách đơn chờ xác nhận thanh toán thành công');
  } catch (err) {
    next(err);
  }
}

export async function approveBooking(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.approveAdminBooking(Number(req.params.id));
    sendSuccess(res, data, 'Duyệt đơn đặt phòng thành công');
  } catch (err) {
    next(err);
  }
}

export async function confirmBookingPayment(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.confirmAdminBookingPayment(Number(req.params.id));
    sendSuccess(res, data, 'Xác nhận đã nhận tiền thanh toán thành công');
  } catch (err) {
    next(err);
  }
}

// Payment Config (VietQR)
export async function getPaymentConfig(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.getAdminPaymentConfig();
    sendSuccess(res, data, 'Lấy cấu hình tài khoản ngân hàng nhận tiền thành công');
  } catch (err) {
    next(err);
  }
}

export async function upsertPaymentConfig(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const data = await adminService.upsertAdminPaymentConfig(req.body);
    sendSuccess(res, data, 'Lưu cấu hình tài khoản ngân hàng nhận tiền thành công');
  } catch (err) {
    next(err);
  }
}

// Hotels & Rooms
export async function getHotels(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.listAdminHotels({
      search: req.query.search as string | undefined,
      city: req.query.city as string | undefined,
      minRating: req.query.minRating !== undefined ? Number(req.query.minRating) : undefined,
    });
    sendSuccess(res, data, 'Lấy danh sách khách sạn thành công');
  } catch (err) {
    next(err);
  }
}

export async function createHotel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.createAdminHotel(req.body);
    sendSuccess(res, data, 'Thêm khách sạn thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateHotel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.updateAdminHotel(Number(req.params.id), req.body);
    sendSuccess(res, data, 'Cập nhật khách sạn thành công');
  } catch (err) {
    next(err);
  }
}

export async function deleteHotel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.deleteAdminHotel(Number(req.params.id));
    sendSuccess(res, data, 'Xóa khách sạn thành công');
  } catch (err) {
    next(err);
  }
}

export async function createRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.createAdminRoom(Number(req.params.hotelId), req.body);
    sendSuccess(res, data, 'Thêm loại phòng thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.updateAdminRoom(Number(req.params.roomId), req.body);
    sendSuccess(res, data, 'Cập nhật loại phòng thành công');
  } catch (err) {
    next(err);
  }
}

export async function deleteRoom(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.deleteAdminRoom(Number(req.params.roomId));
    sendSuccess(res, data, 'Xóa loại phòng thành công');
  } catch (err) {
    next(err);
  }
}

// Users
export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.listAdminUsers({
      role: req.query.role as string | undefined,
      search: req.query.search as string | undefined,
    });
    sendSuccess(res, data, 'Lấy danh sách người dùng thành công');
  } catch (err) {
    next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.createAdminUser(req.body);
    sendSuccess(res, data, 'Thêm người dùng thành công', 201);
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.updateAdminUser(
      req.user!.userId,
      Number(req.params.id),
      req.body,
    );
    sendSuccess(res, data, 'Cập nhật người dùng thành công');
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.deleteAdminUser(req.user!.userId, Number(req.params.id));
    sendSuccess(res, data, 'Xóa người dùng thành công');
  } catch (err) {
    next(err);
  }
}

// Reviews
export async function getReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.listAdminReviews({
      rating: req.query.rating !== undefined ? Number(req.query.rating) : undefined,
      hotelId: req.query.hotelId !== undefined ? Number(req.query.hotelId) : undefined,
      search: req.query.search as string | undefined,
    });
    sendSuccess(res, data, 'Lấy danh sách đánh giá thành công');
  } catch (err) {
    next(err);
  }
}

export async function deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await adminService.deleteAdminReview(Number(req.params.id));
    sendSuccess(res, data, 'Xóa đánh giá và cập nhật điểm khách sạn thành công');
  } catch (err) {
    next(err);
  }
}
