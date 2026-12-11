import {
  Booking as PrismaBooking,
  BookingStatus as PrismaBookingStatus,
  Payment as PrismaPayment,
  PaymentStatus as PrismaPaymentStatus,
  Prisma,
} from '@prisma/client';
import {
  BOOKING_STATUS,
  BookingResponse,
  CreateBookingRequest,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

export type BookingWithRelations = PrismaBooking & {
  room?: {
    roomType: string;
    hotel: {
      id: number;
      name: string;
      city: string;
      thumbnailUrl: string | null;
    };
  };
  payment?: PrismaPayment | null;
};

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
    totalPrice: Number(record.totalPrice),
    status: record.status,
    hasReview: hotelId !== undefined ? Boolean(reviewedHotelIds?.has(hotelId)) : false,
    createdAt: record.createdAt.toISOString(),
    hotelId,
    hotelName: record.room?.hotel.name,
    hotelCity: record.room?.hotel.city,
    hotelThumbnail: coverImage,
    coverImage,
    roomType: record.room?.roomType,
    payment: record.payment
      ? {
          id: record.payment.id,
          bookingId: record.payment.bookingId,
          amount: Number(record.payment.amount),
          provider: record.payment.provider,
          paymentMethod: record.payment.paymentMethod,
          transactionRef: record.payment.transactionRef,
          status: record.payment.status,
          paidAt: record.payment.paidAt ? record.payment.paidAt.toISOString() : null,
          createdAt: record.payment.createdAt.toISOString(),
        }
      : null,
  };
}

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
  payment: true,
} as const;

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

  const normalizedProvider =
    input.paymentMethod?.toUpperCase() === 'MOMO' ? 'MOMO' : 'VNPAY';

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

    const totalPrice = Number(room.price) * nights;

    return tx.booking.create({
      data: {
        userId,
        roomId: room.id,
        checkIn,
        checkOut,
        guestsCount: input.guests,
        totalPrice,
        status: PrismaBookingStatus.pending,
        payment: {
          create: {
            amount: totalPrice,
            provider: normalizedProvider,
            paymentMethod: normalizedProvider,
            status: PrismaPaymentStatus.pending,
          },
        },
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
      include: { payment: true },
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

    if (existing.payment && existing.payment.status === PrismaPaymentStatus.paid) {
      await tx.payment.update({
        where: { id: existing.payment.id },
        data: { status: PrismaPaymentStatus.refunded },
      });
    }

    const cancelled = await tx.booking.update({
      where: { id: existing.id },
      data: { status: PrismaBookingStatus.cancelled },
      include: bookingInclude,
    });

    const hotelName = cancelled.room?.hotel.name ?? 'khách sạn';
    await tx.notification.create({
      data: {
        userId,
        title: 'Đã hủy đặt phòng',
        message: `Đơn đặt phòng ${formatBookingCode(cancelled.id)} tại ${hotelName} đã được hủy thành công.`,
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
