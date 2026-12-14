import {
  Hotel as PrismaHotel,
  Prisma,
  Review as PrismaReview,
  Room as PrismaRoom,
  RoomImage as PrismaRoomImage,
} from '@prisma/client';
import {
  Destination,
  Hotel,
  HotelDetail,
  HotelReview,
  HotelSearchParams,
  PaginatedResponse,
  Room,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';

const DEFAULT_AMENITIES = ['WiFi', 'Pool', 'Spa', 'Restaurant', 'Parking'];

const FEATURED_DESTINATION_IMAGES: Record<string, string> = {
  'Đà Nẵng': 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600&q=80',
  'Da Nang': 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?w=600&q=80',
  'Phú Quốc': 'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?w=600&q=80',
  'Phu Quoc': 'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?w=600&q=80',
  'Nha Trang': 'https://images.unsplash.com/photo-1573790387438-4da905039392?w=600&q=80',
  'Hà Nội': 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=600&q=80',
  'Ha Noi': 'https://images.unsplash.com/photo-1555921015-5532091f6026?w=600&q=80',
  'TP. Hồ Chí Minh': 'https://images.unsplash.com/photo-1583417319070-4a69db38a482?w=600&q=80',
  'Đà Lạt': 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=600&q=80',
  'Da Lat': 'https://images.unsplash.com/photo-1510798831971-661eb04b3739?w=600&q=80',
  'Hội An': 'https://images.unsplash.com/photo-1528127269322-539801943592?w=600&q=80',
  'Hoi An': 'https://images.unsplash.com/photo-1528127269322-539801943592?w=600&q=80',
};

const FALLBACK_DESTINATION_IMAGE =
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600&q=80';

type HotelWithListMeta = PrismaHotel & {
  rooms?: {
    price: Prisma.Decimal;
    supportsHourly: boolean;
    hourlyPrice: Prisma.Decimal | null;
  }[];
  _count?: { reviews: number };
};

type RoomWithImages = PrismaRoom & {
  images: PrismaRoomImage[];
};

type ReviewWithUser = PrismaReview & {
  user: { fullName: string };
};

function mapHotel(record: HotelWithListMeta): Hotel {
  const prices = record.rooms?.map((r) => Number(r.price)) ?? [];
  const minPrice = prices.length > 0 ? Math.min(...prices) : undefined;
  const hourlyPrices =
    record.rooms
      ?.filter((r) => r.supportsHourly && r.hourlyPrice !== null && Number(r.hourlyPrice) > 0)
      .map((r) => Number(r.hourlyPrice)) ?? [];
  const supportsHourly = hourlyPrices.length > 0;
  const minHourlyPrice = supportsHourly ? Math.min(...hourlyPrices) : null;

  return {
    id: record.id,
    name: record.name,
    city: record.city,
    address: record.address,
    description: record.description,
    rating: Number(record.rating),
    reviewCount: record._count?.reviews ?? 0,
    thumbnailUrl: record.thumbnailUrl,
    minPrice,
    pricePerNightFrom: minPrice,
    supportsHourly,
    minHourlyPrice,
    createdAt: record.createdAt.toISOString(),
  };
}

function mapRoom(record: RoomWithImages): Room {
  return {
    id: record.id,
    hotelId: record.hotelId,
    roomType: record.roomType,
    price: Number(record.price),
    supportsHourly: record.supportsHourly,
    hourlyPrice: record.hourlyPrice !== null ? Number(record.hourlyPrice) : null,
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
  const keyword = (params.keyword ?? params.search)?.trim();

  if (keyword) {
    where.OR = [
      { name: { contains: keyword } },
      { city: { contains: keyword } },
      { address: { contains: keyword } },
    ];
  }

  if (params.city && params.city.trim()) {
    where.city = { contains: params.city.trim() };
  }

  if (params.minRating !== undefined && !Number.isNaN(params.minRating)) {
    where.rating = { gte: Number(params.minRating) };
  }

  const hasMinPrice = params.minPrice !== undefined && !Number.isNaN(params.minPrice);
  const hasMaxPrice = params.maxPrice !== undefined && !Number.isNaN(params.maxPrice);
  const roomFilter: Prisma.RoomWhereInput = {};

  if (params.bookingType === 'HOURLY') {
    roomFilter.supportsHourly = true;
    roomFilter.hourlyPrice = {
      gt: 0,
      ...(hasMinPrice ? { gte: Number(params.minPrice) } : {}),
      ...(hasMaxPrice ? { lte: Number(params.maxPrice) } : {}),
    };
  } else if (hasMinPrice || hasMaxPrice) {
    roomFilter.price = {
      ...(hasMinPrice ? { gte: Number(params.minPrice) } : {}),
      ...(hasMaxPrice ? { lte: Number(params.maxPrice) } : {}),
    };
  }

  if (Object.keys(roomFilter).length > 0) {
    where.rooms = { some: roomFilter };
  }

  const [total, records] = await Promise.all([
    prisma.hotel.count({ where }),
    prisma.hotel.findMany({
      where,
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
      orderBy: [{ rating: 'desc' }, { id: 'desc' }],
      take: limit,
      skip,
    }),
  ]);

  let items = records.map(mapHotel);

  if (params.bookingType === 'HOURLY') {
    if (params.sortBy === 'price_desc') {
      items = items.sort((a, b) => (b.minHourlyPrice ?? 0) - (a.minHourlyPrice ?? 0));
    } else if (params.sortBy === 'price_asc' || !params.sortBy) {
      items = items.sort(
        (a, b) => (a.minHourlyPrice ?? Infinity) - (b.minHourlyPrice ?? Infinity),
      );
    }
  } else if (params.sortBy === 'price_asc') {
    items = items.sort((a, b) => (a.minPrice ?? Infinity) - (b.minPrice ?? Infinity));
  } else if (params.sortBy === 'price_desc') {
    items = items.sort((a, b) => (b.minPrice ?? 0) - (a.minPrice ?? 0));
  }

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getHotelById(hotelId: number): Promise<HotelDetail> {
  if (!Number.isInteger(hotelId) || hotelId <= 0) {
    throw new AppError('ID khách sạn không hợp lệ', 400);
  }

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
      _count: { select: { reviews: true } },
    },
  });

  if (!record) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  const imageSet = new Set<string>();
  if (record.thumbnailUrl) {
    imageSet.add(record.thumbnailUrl);
  }
  for (const room of record.rooms) {
    for (const img of room.images) {
      if (img.imageUrl) {
        imageSet.add(img.imageUrl);
      }
    }
  }

  return {
    ...mapHotel(record),
    images: Array.from(imageSet),
    amenities: DEFAULT_AMENITIES,
    rooms: record.rooms.map(mapRoom),
    reviews: record.reviews.map(mapReview),
  };
}

export async function listDestinations(): Promise<Destination[]> {
  const hotels = await prisma.hotel.findMany({
    select: {
      city: true,
      thumbnailUrl: true,
    },
    orderBy: { rating: 'desc' },
  });

  const cityMap = new Map<string, Destination>();

  for (const hotel of hotels) {
    const existing = cityMap.get(hotel.city);
    if (existing) {
      existing.hotelCount += 1;
    } else {
      cityMap.set(hotel.city, {
        city: hotel.city,
        imageUrl:
          FEATURED_DESTINATION_IMAGES[hotel.city] ??
          hotel.thumbnailUrl ??
          FALLBACK_DESTINATION_IMAGE,
        hotelCount: 1,
      });
    }
  }

  return Array.from(cityMap.values());
}
