import {
  Booking as PrismaBooking,
  BookingStatus as PrismaBookingStatus,
  Payment as PrismaPayment,
  PaymentStatus as PrismaPaymentStatus,
} from '@prisma/client';
import { BOOKING_STATUS, Booking, CreateBookingInput } from '@hotel-booking/shared';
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

function mapBooking(record: BookingWithRelations): Booking {
  return {
    id: record.id,
    userId: record.userId,
    roomId: record.roomId,
    checkIn: record.checkIn.toISOString().slice(0, 10),
    checkOut: record.checkOut.toISOString().slice(0, 10),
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
  input: CreateBookingInput,
): Promise<Booking> {
  const checkIn = new Date(input.checkIn);
  const checkOut = new Date(input.checkOut);
  const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));

  if (nights <= 0) {
    throw new AppError('Khoảng thời gian đặt phòng không hợp lệ', 400);
  }

  const created = await prisma.$transaction(async (tx) => {
    const room = await tx.room.findUnique({
      where: { id: input.roomId },
    });

    if (!room) {
      throw new AppError('Không tìm thấy phòng yêu cầu', 404);
    }
    if (input.guestsCount > room.capacity) {
      throw new AppError(`Phòng chỉ hỗ trợ tối đa ${room.capacity} khách`, 400);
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
      throw new AppError('Loại phòng này đã hết phòng trống trong khoảng thời gian đã chọn', 409);
    }

    const totalPrice = Number(room.price) * nights;

    return tx.booking.create({
      data: {
        userId,
        roomId: room.id,
        checkIn,
        checkOut,
        guestsCount: input.guestsCount,
        totalPrice,
        status: PrismaBookingStatus.confirmed,
        payment: {
          create: {
            amount: totalPrice,
            paymentMethod: input.paymentMethod ?? 'cash',
            status: PrismaPaymentStatus.pending,
          },
        },
      },
      include: bookingInclude,
    });
  });

  return mapBooking(created);
}

export async function listUserBookings(userId: number): Promise<Booking[]> {
  const records = await prisma.booking.findMany({
    where: { userId },
    include: bookingInclude,
    orderBy: { createdAt: 'desc' },
  });

  return records.map(mapBooking);
}

export async function getBookingById(userId: number, bookingId: number): Promise<Booking> {
  const record = await prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: bookingInclude,
  });

  if (!record) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }

  return mapBooking(record);
}

export async function cancelBooking(userId: number, bookingId: number): Promise<Booking> {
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
