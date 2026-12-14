import { FavoriteToggleResponse, Hotel } from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

export async function toggleFavorite(
  userId: number,
  hotelId: number,
): Promise<FavoriteToggleResponse> {
  if (!Number.isInteger(hotelId) || hotelId <= 0) {
    throw new AppError('ID khách sạn không hợp lệ', 400);
  }

  const hotel = await prisma.hotel.findUnique({
    where: { id: hotelId },
    select: { id: true },
  });
  if (!hotel) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  const existing = await prisma.favorite.findUnique({
    where: {
      userId_hotelId: { userId, hotelId },
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    return { isFavorite: false };
  }

  await prisma.favorite.create({
    data: { userId, hotelId },
  });
  return { isFavorite: true };
}

export async function listUserFavorites(userId: number): Promise<Hotel[]> {
  const favorites = await prisma.favorite.findMany({
    where: { userId },
    include: {
      hotel: {
        include: {
          rooms: {
            select: {
              price: true,
              supportsHourly: true,
              hourlyPrice: true,
            },
          },
          _count: { select: { reviews: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return favorites.map(({ hotel }) => {
    const prices = hotel.rooms.map((r) => Number(r.price));
    const minPrice = prices.length > 0 ? Math.min(...prices) : undefined;
    const hourlyPrices = hotel.rooms
      .filter((r) => r.supportsHourly && r.hourlyPrice !== null && Number(r.hourlyPrice) > 0)
      .map((r) => Number(r.hourlyPrice));
    const supportsHourly = hourlyPrices.length > 0;
    const minHourlyPrice = supportsHourly ? Math.min(...hourlyPrices) : null;

    return {
      id: hotel.id,
      name: hotel.name,
      city: hotel.city,
      address: hotel.address,
      description: hotel.description,
      rating: Number(hotel.rating),
      reviewCount: hotel._count.reviews,
      thumbnailUrl: hotel.thumbnailUrl,
      minPrice,
      pricePerNightFrom: minPrice,
      supportsHourly,
      minHourlyPrice,
      createdAt: hotel.createdAt.toISOString(),
    };
  });
}
