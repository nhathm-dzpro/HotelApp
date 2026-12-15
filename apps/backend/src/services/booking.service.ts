import crypto from 'crypto';
import {
  BookingStatus as PrismaBookingStatus,
  BookingType as PrismaBookingType,
  PaymentStatus as PrismaPaymentStatus,
  Prisma,
  RefundStatus as PrismaRefundStatus,
} from '@prisma/client';
import {
  BOOKING_STATUS,
  BOOKING_TYPES,
  BookedSlot,
  BookingPaymentStatusResponse,
  BookingResponse,
  CreateBookingRequest,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

export const bookingInclude = {
  room: {
    select: {
      roomType: true,
      hotel: {
        select: {
          id: true,
          name: true,
          city: true,
          thumbnailUrl: true,
        },
      },
    },
  },
  payments: {
    orderBy: { createdAt: 'desc' as const },
    include: {
      attempts: { orderBy: { attemptNumber: 'desc' as const } },
      refunds: { orderBy: { createdAt: 'desc' as const } },
    },
  },
} as const;

export type BookingWithRelations = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;

export function formatBookingCode(id: number): string {
  return `#HB${String(id).padStart(6, '0')}`;
}

function calculateNights(checkIn: Date, checkOut: Date): number {
  return Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
}

export function mapBooking(
  record: BookingWithRelations,
  reviewedHotelIds?: Set<number>,
): BookingResponse {
  const isHourly = record.bookingType === PrismaBookingType.HOURLY;
  const nights = isHourly ? 0 : Math.max(1, calculateNights(record.checkIn, record.checkOut));
  const hotelId = record.room?.hotel.id;
  const coverImage = record.room?.hotel.thumbnailUrl ?? null;

  const succeededPayment = record.payments.find(
    (p) => p.status === PrismaPaymentStatus.SUCCEEDED,
  );
  const primaryPayment = succeededPayment ?? record.payments[0] ?? null;
  const latestRefund = primaryPayment?.refunds?.[0] ?? null;

  return {
    id: record.id,
    bookingCode: formatBookingCode(record.id),
    userId: record.userId,
    roomId: record.roomId,
    bookingType: record.bookingType,
    durationHours: record.durationHours ?? null,
    checkIn: isHourly
      ? record.checkIn.toISOString()
      : record.checkIn.toISOString().slice(0, 10),
    checkOut: isHourly
      ? record.checkOut.toISOString()
      : record.checkOut.toISOString().slice(0, 10),
    nights,
    guests: record.guestsCount,
    guestsCount: record.guestsCount,
    totalPrice: Math.round(Number(record.totalPrice)),
    status: record.status,
    hasReview: hotelId !== undefined ? Boolean(reviewedHotelIds?.has(hotelId)) : false,
    createdAt: record.createdAt.toISOString(),
    hotelId,
    hotelName: record.room?.hotel.name,
    hotelCity: record.room?.hotel.city,
    hotelThumbnail: coverImage,
    coverImage,
    roomType: record.room?.roomType,
    payment: primaryPayment
      ? {
          id: primaryPayment.id,
          bookingId: primaryPayment.bookingId,
          paymentMethodId: primaryPayment.paymentMethodId,
          amount: primaryPayment.amount,
          currency: primaryPayment.currency,
          provider: primaryPayment.provider,
          paymentMethod: primaryPayment.paymentMethodName,
          transactionRef: primaryPayment.transactionRef,
          providerPaymentId: primaryPayment.providerPaymentId,
          idempotencyKey: primaryPayment.idempotencyKey,
          status: primaryPayment.status,
          paidAt: primaryPayment.paidAt ? primaryPayment.paidAt.toISOString() : null,
          createdAt: primaryPayment.createdAt.toISOString(),
          attempts: primaryPayment.attempts.map((a) => ({
            id: a.id,
            paymentId: a.paymentId,
            attemptNumber: a.attemptNumber,
            providerReference: a.providerReference,
            status: a.status,
            failureCode: a.failureCode,
            failureMessage: a.failureMessage,
            startedAt: a.startedAt.toISOString(),
            completedAt: a.completedAt ? a.completedAt.toISOString() : null,
          })),
          refunds: primaryPayment.refunds.map((r) => ({
            id: r.id,
            paymentId: r.paymentId,
            providerRefundId: r.providerRefundId,
            amount: r.amount,
            currency: r.currency,
            status: r.status,
            reason: r.reason,
            idempotencyKey: r.idempotencyKey,
            createdAt: r.createdAt.toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          })),
        }
      : null,
    refund: latestRefund
      ? {
          id: latestRefund.id,
          paymentId: latestRefund.paymentId,
          providerRefundId: latestRefund.providerRefundId,
          amount: latestRefund.amount,
          currency: latestRefund.currency,
          status: latestRefund.status,
          reason: latestRefund.reason,
          idempotencyKey: latestRefund.idempotencyKey,
          createdAt: latestRefund.createdAt.toISOString(),
          updatedAt: latestRefund.updatedAt.toISOString(),
        }
      : null,
  };
}

export async function getRoomBookedSlots(
  roomId: number,
  dateStr: string,
): Promise<BookedSlot[]> {
  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new AppError('ID phòng không hợp lệ', 400);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new AppError('Tham số date không hợp lệ (định dạng YYYY-MM-DD)', 400);
  }

  const room = await prisma.room.findUnique({
    where: { id: roomId },
    select: { id: true },
  });
  if (!room) {
    throw new AppError('Không tìm thấy loại phòng yêu cầu', 404);
  }

  // Expand by ±12h around UTC day boundaries to safely cover all local timezones (e.g. UTC+7)
  const dayStartUtc = new Date(`${dateStr}T00:00:00.000Z`);
  const windowStart = new Date(dayStartUtc.getTime() - 12 * 60 * 60 * 1000);
  const windowEnd = new Date(dayStartUtc.getTime() + 36 * 60 * 60 * 1000);

  const activeBookings = await prisma.booking.findMany({
    where: {
      roomId,
      status: {
        in: [PrismaBookingStatus.pending, PrismaBookingStatus.confirmed],
      },
      checkIn: { lt: windowEnd },
      checkOut: { gt: windowStart },
    },
    select: {
      checkIn: true,
      checkOut: true,
    },
    orderBy: { checkIn: 'asc' },
  });

  return activeBookings.map((b) => ({
    checkIn: b.checkIn.toISOString(),
    checkOut: b.checkOut.toISOString(),
  }));
}

export async function createBooking(
  userId: number,
  input: CreateBookingRequest,
): Promise<BookingResponse> {
  const bookingType = input.bookingType ?? BOOKING_TYPES.OVERNIGHT;
  const todayIso = new Date().toISOString().slice(0, 10);

  if (bookingType === BOOKING_TYPES.HOURLY) {
    const durationHours = Number(input.durationHours);
    if (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 6) {
      throw new AppError('Thời lượng thuê theo giờ phải từ 1 đến 6 giờ', 400);
    }

    const checkIn = new Date(input.checkIn);
    if (Number.isNaN(checkIn.getTime())) {
      throw new AppError('Thời điểm nhận phòng không hợp lệ', 400);
    }

    const checkInDateOnly = input.checkIn.slice(0, 10);
    if (checkInDateOnly < todayIso) {
      throw new AppError('Ngày nhận phòng không được nằm trong quá khứ', 400);
    }

    const checkOut = new Date(checkIn.getTime() + durationHours * 60 * 60 * 1000);

    const created = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({
        where: { id: input.roomId },
      });

      if (!room) {
        throw new AppError('Không tìm thấy loại phòng yêu cầu', 404);
      }
      if (!room.supportsHourly || room.hourlyPrice === null || Number(room.hourlyPrice) <= 0) {
        throw new AppError('Loại phòng này hiện chưa hỗ trợ đặt theo giờ', 400);
      }
      if (input.guests > room.capacity) {
        throw new AppError(`Loại phòng này chỉ hỗ trợ tối đa ${room.capacity} khách`, 400);
      }

      const overlappingCount = await tx.booking.count({
        where: {
          roomId: room.id,
          status: {
            in: [PrismaBookingStatus.pending, PrismaBookingStatus.confirmed],
          },
          checkIn: { lt: checkOut },
          checkOut: { gt: checkIn },
        },
      });

      if (overlappingCount >= room.quantity) {
        throw new AppError(
          'Phòng đã kín lịch trong khung giờ bạn chọn. Vui lòng chọn khung giờ hoặc loại phòng khác.',
          409,
        );
      }

      const totalPrice = Math.round(Number(room.hourlyPrice)) * durationHours;

      return tx.booking.create({
        data: {
          userId,
          roomId: room.id,
          bookingType: PrismaBookingType.HOURLY,
          durationHours,
          checkIn,
          checkOut,
          guestsCount: input.guests,
          totalPrice,
          status: PrismaBookingStatus.pending,
        },
        include: bookingInclude,
      });
    });

    return mapBooking(created);
  }

  // Standard OVERNIGHT booking flow
  if (!input.checkOut) {
    throw new AppError('Vui lòng chọn ngày trả phòng', 400);
  }

  const checkInDateStr = input.checkIn.slice(0, 10);
  const checkOutDateStr = input.checkOut.slice(0, 10);

  if (checkInDateStr < todayIso) {
    throw new AppError('Ngày nhận phòng không được nằm trong quá khứ', 400);
  }
  if (checkOutDateStr <= checkInDateStr) {
    throw new AppError('Ngày trả phòng phải sau ngày nhận phòng', 400);
  }

  const checkIn = new Date(`${checkInDateStr}T00:00:00.000Z`);
  const checkOut = new Date(`${checkOutDateStr}T00:00:00.000Z`);
  const nights = calculateNights(checkIn, checkOut);

  if (Number.isNaN(nights) || nights <= 0) {
    throw new AppError('Khoảng thời gian đặt phòng không hợp lệ', 400);
  }

  const created = await prisma.$transaction(async (tx) => {
    const room = await tx.room.findUnique({
      where: { id: input.roomId },
    });

    if (!room) {
      throw new AppError('Không tìm thấy loại phòng yêu cầu', 404);
    }
    if (input.guests > room.capacity) {
      throw new AppError(`Loại phòng này chỉ hỗ trợ tối đa ${room.capacity} khách`, 400);
    }

    const overlappingCount = await tx.booking.count({
      where: {
        roomId: room.id,
        status: {
          in: [PrismaBookingStatus.pending, PrismaBookingStatus.confirmed],
        },
        checkIn: { lt: checkOut },
        checkOut: { gt: checkIn },
      },
    });

    if (overlappingCount >= room.quantity) {
      throw new AppError(
        'Phòng đã kín lịch trong khoảng ngày bạn chọn. Vui lòng chọn ngày hoặc loại phòng khác.',
        409,
      );
    }

    const totalPrice = Math.round(Number(room.price)) * nights;

    return tx.booking.create({
      data: {
        userId,
        roomId: room.id,
        bookingType: PrismaBookingType.OVERNIGHT,
        durationHours: null,
        checkIn,
        checkOut,
        guestsCount: input.guests,
        totalPrice,
        status: PrismaBookingStatus.pending,
      },
      include: bookingInclude,
    });
  });

  return mapBooking(created);
}

export async function listUserBookings(
  userId: number,
  statusFilter?: string,
): Promise<BookingResponse[]> {
  const where: Prisma.BookingWhereInput = { userId };

  if (statusFilter) {
    const normalized = statusFilter.trim().toLowerCase();
    if (normalized === 'upcoming' || normalized === 'confirmed') {
      where.status = {
        in: [PrismaBookingStatus.pending, PrismaBookingStatus.confirmed],
      };
    } else if (normalized === 'completed') {
      where.status = PrismaBookingStatus.completed;
    } else if (normalized === 'cancelled') {
      where.status = PrismaBookingStatus.cancelled;
    } else if (normalized === 'pending') {
      where.status = PrismaBookingStatus.pending;
    }
  }

  const [records, userReviews] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.review.findMany({
      where: { userId },
      select: { hotelId: true },
    }),
  ]);

  const reviewedHotelIds = new Set(userReviews.map((r) => r.hotelId));
  return records.map((record) => mapBooking(record, reviewedHotelIds));
}

export async function getBookingPaymentStatus(
  userId: number,
  bookingId: number,
): Promise<BookingPaymentStatusResponse> {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError('ID đơn đặt phòng không hợp lệ', 400);
  }

  const record = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    select: {
      id: true,
      status: true,
      payments: {
        orderBy: { createdAt: 'desc' },
        select: { status: true },
      },
    },
  });

  if (!record) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }

  const succeeded = record.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED);
  const paymentStatus = succeeded ? 'PAID' : (record.payments[0]?.status ?? 'PENDING');

  return {
    bookingId: record.id,
    bookingStatus: record.status,
    paymentStatus,
  };
}

export async function getBookingById(userId: number, bookingId: number): Promise<BookingResponse> {
  const [record, userReviews] = await Promise.all([
    prisma.booking.findFirst({
      where: { id: bookingId, userId },
      include: bookingInclude,
    }),
    prisma.review.findMany({
      where: { userId },
      select: { hotelId: true },
    }),
  ]);

  if (!record) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }

  const reviewedHotelIds = new Set(userReviews.map((r) => r.hotelId));
  return mapBooking(record, reviewedHotelIds);
}

export async function cancelBooking(userId: number, bookingId: number): Promise<BookingResponse> {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError('ID đơn đặt phòng không hợp lệ', 400);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findFirst({
      where: { id: bookingId, userId },
      include: bookingInclude,
    });

    if (!existing) {
      throw new AppError('Không tìm thấy đơn đặt phòng', 404);
    }
    if (existing.status === BOOKING_STATUS.CANCELLED) {
      throw new AppError('Đơn đặt phòng đã được hủy trước đó', 400);
    }
    if (existing.status === BOOKING_STATUS.COMPLETED) {
      throw new AppError('Không thể hủy đơn đặt phòng đã hoàn thành', 400);
    }

    const succeededPayment = existing.payments.find(
      (p) => p.status === PrismaPaymentStatus.SUCCEEDED,
    );

    let refundedAmount = 0;

    if (succeededPayment) {
      // Financial invariant: alreadyRefunded + newRefund <= payment.amount
      const refundedAgg = await tx.refund.aggregate({
        where: {
          paymentId: succeededPayment.id,
          status: {
            in: [
              PrismaRefundStatus.PENDING,
              PrismaRefundStatus.PROCESSING,
              PrismaRefundStatus.SUCCEEDED,
            ],
          },
        },
        _sum: { amount: true },
      });

      const alreadyRefunded = refundedAgg._sum.amount ?? 0;
      const remainingRefundable = succeededPayment.amount - alreadyRefunded;

      if (remainingRefundable > 0) {
        if (alreadyRefunded + remainingRefundable > succeededPayment.amount) {
          throw new AppError('Số tiền hoàn vượt quá số tiền đã thanh toán', 400);
        }

        const refundIdempotencyKey = `rfnd_booking_${existing.id}_pay_${succeededPayment.id}`;
        const existingRefund = await tx.refund.findUnique({
          where: { idempotencyKey: refundIdempotencyKey },
        });

        if (!existingRefund) {
          await tx.refund.create({
            data: {
              paymentId: succeededPayment.id,
              providerRefundId: `RF_${crypto.randomUUID().replace(/-/g, '').slice(0, 14).toUpperCase()}`,
              amount: remainingRefundable,
              currency: succeededPayment.currency,
              status: PrismaRefundStatus.SUCCEEDED,
              reason: 'Khách hàng hủy đơn đặt phòng',
              idempotencyKey: refundIdempotencyKey,
            },
          });
          refundedAmount = remainingRefundable;
        }
      }
    } else {
      // Cancel any pending payments for this booking
      await tx.payment.updateMany({
        where: {
          bookingId: existing.id,
          status: { in: [PrismaPaymentStatus.PENDING, PrismaPaymentStatus.PROCESSING] },
        },
        data: { status: PrismaPaymentStatus.CANCELLED },
      });
    }

    const cancelled = await tx.booking.update({
      where: { id: existing.id },
      data: { status: PrismaBookingStatus.cancelled },
      include: bookingInclude,
    });

    const hotelName = cancelled.room?.hotel.name ?? 'khách sạn';
    const bookingCode = formatBookingCode(cancelled.id);

    await tx.notification.create({
      data: {
        userId,
        title: refundedAmount > 0 ? 'Đã hủy đơn & hoàn tiền thành công' : 'Đã hủy đặt phòng',
        message:
          refundedAmount > 0
            ? `Đơn ${bookingCode} tại ${hotelName} đã được hủy. Số tiền ${refundedAmount.toLocaleString('vi-VN')} ₫ đã được hoàn về ${succeededPayment?.paymentMethodName ?? 'phương thức thanh toán gốc'}.`
            : `Đơn đặt phòng ${bookingCode} tại ${hotelName} đã được hủy thành công.`,
        type: 'booking_cancelled',
      },
    });

    return cancelled;
  });

  const userReviews = await prisma.review.findMany({
    where: { userId },
    select: { hotelId: true },
  });
  const reviewedHotelIds = new Set(userReviews.map((r) => r.hotelId));
  return mapBooking(updated, reviewedHotelIds);
}
