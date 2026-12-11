import { BookingStatus as PrismaBookingStatus } from '@prisma/client';
import { CreateReviewRequest, HotelReview } from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

export interface CreateReviewResult {
  review: HotelReview;
  hotelRating: number;
  reviewCount: number;
}

export async function createReview(
  userId: number,
  input: CreateReviewRequest,
): Promise<CreateReviewResult> {
  return prisma.$transaction(async (tx) => {
    // 1. Verify the user owns a valid booking for this hotel
    const booking = await tx.booking.findFirst({
      where: {
        id: input.bookingId,
        userId,
        room: {
          hotelId: input.hotelId,
        },
      },
    });

    if (!booking) {
      throw new AppError('Không tìm thấy đơn đặt phòng hợp lệ cho khách sạn này', 404);
    }

    if (booking.status === PrismaBookingStatus.cancelled) {
      throw new AppError('Không thể đánh giá đơn đặt phòng đã bị hủy', 400);
    }

    // 2. Prevent duplicate reviews by the same user for this hotel
    const existingReview = await tx.review.findFirst({
      where: {
        userId,
        hotelId: input.hotelId,
      },
      select: { id: true },
    });

    if (existingReview) {
      throw new AppError('Bạn đã gửi đánh giá cho khách sạn này trước đó', 409);
    }

    // 3. Create the review
    const created = await tx.review.create({
      data: {
        userId,
        hotelId: input.hotelId,
        rating: input.rating,
        comment: input.comment,
      },
      include: {
        user: { select: { fullName: true } },
      },
    });

    // 4. Recalculate average hotel rating & reviewCount inside the same transaction
    const aggregate = await tx.review.aggregate({
      where: { hotelId: input.hotelId },
      _avg: { rating: true },
      _count: { id: true },
    });

    const hotelRating = Number((aggregate._avg.rating ?? input.rating).toFixed(1));
    const reviewCount = aggregate._count.id;

    await tx.hotel.update({
      where: { id: input.hotelId },
      data: { rating: hotelRating },
    });

    return {
      review: {
        id: created.id,
        userId: created.userId,
        hotelId: created.hotelId,
        rating: created.rating,
        comment: created.comment,
        userName: created.user.fullName,
        createdAt: created.createdAt.toISOString(),
      },
      hotelRating,
      reviewCount,
    };
  });
}
