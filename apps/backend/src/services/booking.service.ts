import {
  Booking as PrismaBooking,
  BookingStatus as PrismaBookingStatus,
  Payment as PrismaPayment,
  PaymentStatus as PrismaPaymentStatus,
} from '@prisma/client';
import {
  BOOKING_STATUS,
  BookingResponse,
  CreateBookingRequest,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

type BookingWithRelations = PrismaBooking & {
  room?: {
    roomType: string;
    hotel: {
      id: number;
      name: string;
      thumbnailUrl: string | null;
    };
  };
  payment?: PrismaPayment | null;
};

function formatBookingCode(id: number): string {
  return `#HB${String(id).padStart(6, '0')}`;
}

function calculateNights(checkIn: Date, checkOut: Date): number {
  return Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
}

function mapBooking(record: BookingWithRelations): BookingResponse {
  const nights = Math.max(1, calculateNights(record.checkIn, record.checkOut));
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
    createdAt: record.createdAt.toISOString(),
    hotelId: record.room?.hotel.id,
    hotelName: record.room?.hotel.name,
    hotelThumbnail: record.room?.hotel.thumbnailUrl,
    roomType: record.room?.roomType,
    payment: record.payment
      ? {
          id: record.payment.id,
          bookingId: record.payment.bookingId,
          amount: Number(record.payment.amount),
          paymentMethod: record.payment.paymentMethod,
          status: record.payment.status,
          createdAt: record.payment.createdAt.toISOString(),
        }
      : null,
  };
}

const bookingInclude = {
  room: {
    select: {
      roomType: true,
      hotel: {
        select: {
          id: true,
          name: true,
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

    // Overlap check: existing.checkIn < new.checkOut && existing.checkOut > new.checkIn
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

    // Server-side authoritative total price calculation
    const totalPrice = Number(room.price) * nights;

    return tx.booking.create({
      data: {
        userId,
        roomId: room.id,
        checkIn,
        checkOut,
        guestsCount: input.guests,
        totalPrice,
        status: PrismaBookingStatus.confirmed,
        payment: {
          create: {
            amount: totalPrice,
            paymentMethod: input.paymentMethod ?? 'cash',
            status: PrismaPaymentStatus.paid,
          },
        },
      },
      include: bookingInclude,
    });
  });

  return mapBooking(created);
}

export async function listUserBookings(userId: number): Promise<BookingResponse[]> {
  const records = await prisma.booking.findMany({
    where: { userId },
    include: bookingInclude,
    orderBy: { createdAt: 'desc' },
  });

  return records.map(mapBooking);
}

export async function getBookingById(userId: number, bookingId: number): Promise<BookingResponse> {
  const record = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: bookingInclude,
  });

  if (!record) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }

  return mapBooking(record);
}

export async function cancelBooking(userId: number, bookingId: number): Promise<BookingResponse> {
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

    return tx.booking.update({
      where: { id: existing.id },
      data: { status: PrismaBookingStatus.cancelled },
      include: bookingInclude,
    });
  });

  return mapBooking(updated);
}
