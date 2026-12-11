import {
  Hotel as PrismaHotel,
  Prisma,
  Review as PrismaReview,
  Room as PrismaRoom,
  RoomImage as PrismaRoomImage,
} from '@prisma/client';
import {
  Hotel,
  HotelDetail,
  HotelReview,
  HotelSearchParams,
  PaginatedResponse,
  Room,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

type HotelWithMinRoomPrice = PrismaHotel & {
  rooms?: { price: Prisma.Decimal }[];
};

type RoomWithImages = PrismaRoom & {
  images: PrismaRoomImage[];
};

type ReviewWithUser = PrismaReview & {
  user: { fullName: string };
};

function mapHotel(record: HotelWithMinRoomPrice): Hotel {
  const prices = record.rooms?.map((r) => Number(r.price)) ?? [];
  const pricePerNightFrom = prices.length > 0 ? Math.min(...prices) : undefined;

  return {
    id: record.id,
    name: record.name,
    city: record.city,
    address: record.address,
    description: record.description,
    rating: Number(record.rating),
    thumbnailUrl: record.thumbnailUrl,
    pricePerNightFrom,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapRoom(record: RoomWithImages): Room {
  return {
    id: record.id,
    hotelId: record.hotelId,
    roomType: record.roomType,
    price: Number(record.price),
    capacity: record.capacity,
    quantity: record.quantity,
    images: record.images.map((img) => ({
      id: img.id,
      roomId: img.roomId,
      imageUrl: img.imageUrl,
    })),
  };
}

function mapReview(record: ReviewWithUser): HotelReview {
  return {
    id: record.id,
    userId: record.userId,
    hotelId: record.hotelId,
    rating: record.rating,
    comment: record.comment,
    userName: record.user.fullName,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listHotels(params: HotelSearchParams): Promise<PaginatedResponse<Hotel>> {
  const page = Math.max(1, Number(params.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(params.limit ?? 10)));
  const skip = (page - 1) * limit;

  const where: Prisma.HotelWhereInput = {};

  if (params.search) {
    where.OR = [
      { name: { contains: params.search } },
      { city: { contains: params.search } },
      { address: { contains: params.search } },
    ];
  }
  if (params.city) {
    where.city = params.city;
  }
  if (params.minRating !== undefined) {
    where.rating = { gte: Number(params.minRating) };
  }

  const [total, records] = await Promise.all([
    prisma.hotel.count({ where }),
    prisma.hotel.findMany({
      where,
      include: {
        rooms: {
          select: { price: true },
        },
      },
      orderBy: [{ rating: 'desc' }, { id: 'desc' }],
      take: limit,
      skip,
    }),
  ]);

  return {
    items: records.map(mapHotel),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getHotelById(hotelId: number): Promise<HotelDetail> {
  const record = await prisma.hotel.findUnique({
    where: { id: hotelId },
    include: {
      rooms: {
        include: { images: true },
        orderBy: { price: 'asc' },
      },
      reviews: {
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!record) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  return {
    ...mapHotel(record),
    rooms: record.rooms.map(mapRoom),
    reviews: record.reviews.map(mapReview),
  };
}
