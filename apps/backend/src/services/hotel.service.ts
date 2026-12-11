import { RowDataPacket } from 'mysql2/promise';
import { Hotel, HotelDetail, HotelSearchParams, PaginatedResponse, Room } from '@hotel-booking/shared';
import { dbPool } from '../config/db';
import { AppError } from '../middlewares/error.middleware';

interface HotelRow extends RowDataPacket {
  id: number;
  name: string;
  description: string;
  address: string;
  city: string;
  country: string;
  star_rating: number;
  average_rating: string | number;
  review_count: number;
  price_per_night_from: string | number;
  thumbnail_url: string;
  images: string | string[];
  amenities: string | string[];
  created_at: Date;
  updated_at: Date;
}

interface RoomRow extends RowDataPacket {
  id: number;
  hotel_id: number;
  name: string;
  description: string | null;
  price_per_night: string | number;
  capacity: number;
  bed_type: string;
  size_sqm: number | null;
  total_rooms: number;
  image_url: string | null;
  amenities: string | string[];
  is_available: number | boolean;
}

function parseJsonArray(val: string | string[] | null | undefined): string[] {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapHotelRow(row: HotelRow): Hotel {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    address: row.address,
    city: row.city,
    country: row.country,
    starRating: row.star_rating,
    averageRating: Number(row.average_rating),
    reviewCount: row.review_count,
    pricePerNightFrom: Number(row.price_per_night_from),
    thumbnailUrl: row.thumbnail_url,
    images: parseJsonArray(row.images),
    amenities: parseJsonArray(row.amenities),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function mapRoomRow(row: RoomRow): Room {
  return {
    id: row.id,
    hotelId: row.hotel_id,
    name: row.name,
    description: row.description,
    pricePerNight: Number(row.price_per_night),
    capacity: row.capacity,
    bedType: row.bed_type,
    sizeSqm: row.size_sqm,
    totalRooms: row.total_rooms,
    imageUrl: row.image_url,
    amenities: parseJsonArray(row.amenities),
    isAvailable: Boolean(row.is_available),
  };
}

export async function listHotels(params: HotelSearchParams): Promise<PaginatedResponse<Hotel>> {
  const page = Math.max(1, Number(params.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(params.limit ?? 10)));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.search) {
    conditions.push('(name LIKE ? OR city LIKE ? OR address LIKE ?)');
    const like = `%${params.search}%`;
    values.push(like, like, like);
  }
  if (params.city) {
    conditions.push('city = ?');
    values.push(params.city);
  }
  if (params.minPrice !== undefined) {
    conditions.push('price_per_night_from >= ?');
    values.push(Number(params.minPrice));
  }
  if (params.maxPrice !== undefined) {
    conditions.push('price_per_night_from <= ?');
    values.push(Number(params.maxPrice));
  }
  if (params.starRating !== undefined) {
    conditions.push('star_rating >= ?');
    values.push(Number(params.starRating));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await dbPool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM hotels ${whereClause}`,
    values,
  );
  const total = Number(countRows[0]?.total ?? 0);

  const [rows] = await dbPool.query<HotelRow[]>(
    `SELECT * FROM hotels ${whereClause} ORDER BY average_rating DESC, id DESC LIMIT ? OFFSET ?`,
    [...values, limit, offset],
  );

  return {
    items: rows.map(mapHotelRow),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getHotelById(hotelId: number): Promise<HotelDetail> {
  const [hotelRows] = await dbPool.query<HotelRow[]>(
    'SELECT * FROM hotels WHERE id = ? LIMIT 1',
    [hotelId],
  );
  if (hotelRows.length === 0) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  const [roomRows] = await dbPool.query<RoomRow[]>(
    'SELECT * FROM rooms WHERE hotel_id = ? ORDER BY price_per_night ASC',
    [hotelId],
  );

  return {
    ...mapHotelRow(hotelRows[0]),
    rooms: roomRows.map(mapRoomRow),
  };
}
