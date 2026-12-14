import crypto from 'crypto';
import {
  BookingStatus as PrismaBookingStatus,
  PaymentStatus as PrismaPaymentStatus,
  Prisma,
  RefundStatus as PrismaRefundStatus,
} from '@prisma/client';
import {
  BOOKING_STATUS,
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
  const nights = Math.max(1, calculateNights(record.checkIn, record.checkOut));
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
    checkIn: record.checkIn.toISOString().slice(0, 10),
    checkOut: record.checkOut.toISOString().slice(0, 10),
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

export async function createBooking(
  userId: number,
  input: CreateBookingRequest,
): Promise<BookingResponse> {
  const todayIso = new Date().toISOString().slice(0, 10);
  if (input.checkIn < todayIso) {
    throw new AppError('Ngày nhận phòng không được nằm trong quá khứ', 400);
  }
  if (input.checkOut <= input.checkIn) {
    throw new AppError('Ngày trả phòng phải sau ngày nhận phòng', 400);
  }

  const checkIn = new Date(`${input.checkIn}T00:00:00.000Z`);
  const checkOut = new Date(`${input.checkOut}T00:00:00.000Z`);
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
