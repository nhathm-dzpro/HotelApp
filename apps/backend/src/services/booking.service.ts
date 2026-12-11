import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { BOOKING_STATUS, Booking, CreateBookingInput } from '@hotel-booking/shared';
import { dbPool } from '../config/db';
import { AppError } from '../middlewares/error.middleware';

interface BookingRow extends RowDataPacket {
  id: number;
  user_id: number;
  hotel_id: number;
  room_id: number;
  check_in_date: Date | string;
  check_out_date: Date | string;
  guests: number;
  total_price: string | number;
  status: Booking['status'];
  special_requests: string | null;
  hotel_name?: string;
  hotel_thumbnail?: string;
  room_name?: string;
  created_at: Date;
  updated_at: Date;
}

function toIsoDate(val: Date | string): string {
  return new Date(val).toISOString().slice(0, 10);
}

function mapBookingRow(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    hotelId: row.hotel_id,
    roomId: row.room_id,
    checkInDate: toIsoDate(row.check_in_date),
    checkOutDate: toIsoDate(row.check_out_date),
    guests: row.guests,
    totalPrice: Number(row.total_price),
    status: row.status,
    specialRequests: row.special_requests,
    hotelName: row.hotel_name,
    hotelThumbnail: row.hotel_thumbnail,
    roomName: row.room_name,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

export async function createBooking(
  userId: number,
  input: CreateBookingInput,
): Promise<Booking> {
  const [roomRows] = await dbPool.query<
    (RowDataPacket & { id: number; hotel_id: number; price_per_night: number; capacity: number; is_available: number })[]
  >('SELECT id, hotel_id, price_per_night, capacity, is_available FROM rooms WHERE id = ? AND hotel_id = ? LIMIT 1', [
    input.roomId,
    input.hotelId,
  ]);

  if (roomRows.length === 0) {
    throw new AppError('Phòng không tồn tại tại khách sạn này', 404);
  }

  const room = roomRows[0];
  if (!room.is_available) {
    throw new AppError('Phòng hiện không khả dụng', 400);
  }
  if (input.guests > room.capacity) {
    throw new AppError(`Phòng chỉ hỗ trợ tối đa ${room.capacity} khách`, 400);
  }

  const checkIn = new Date(input.checkInDate);
  const checkOut = new Date(input.checkOutDate);
  const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
  if (nights <= 0) {
    throw new AppError('Khoảng thời gian đặt phòng không hợp lệ', 400);
  }

  const totalPrice = Number(room.price_per_night) * nights;

  const [result] = await dbPool.query<ResultSetHeader>(
    `INSERT INTO bookings (user_id, hotel_id, room_id, check_in_date, check_out_date, guests, total_price, status, special_requests)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      input.hotelId,
      input.roomId,
      input.checkInDate,
      input.checkOutDate,
      input.guests,
      totalPrice,
      BOOKING_STATUS.CONFIRMED,
      input.specialRequests || null,
    ],
  );

  return getBookingById(userId, result.insertId);
}

export async function listUserBookings(userId: number): Promise<Booking[]> {
  const [rows] = await dbPool.query<BookingRow[]>(
    `SELECT b.*, h.name AS hotel_name, h.thumbnail_url AS hotel_thumbnail, r.name AS room_name
     FROM bookings b
     INNER JOIN hotels h ON h.id = b.hotel_id
     INNER JOIN rooms r ON r.id = b.room_id
     WHERE b.user_id = ?
     ORDER BY b.created_at DESC`,
    [userId],
  );
  return rows.map(mapBookingRow);
}

export async function getBookingById(userId: number, bookingId: number): Promise<Booking> {
  const [rows] = await dbPool.query<BookingRow[]>(
    `SELECT b.*, h.name AS hotel_name, h.thumbnail_url AS hotel_thumbnail, r.name AS room_name
     FROM bookings b
     INNER JOIN hotels h ON h.id = b.hotel_id
     INNER JOIN rooms r ON r.id = b.room_id
     WHERE b.id = ? AND b.user_id = ?
     LIMIT 1`,
    [bookingId, userId],
  );
  if (rows.length === 0) {
    throw new AppError('Không tìm thấy đơn đặt phòng', 404);
  }
  return mapBookingRow(rows[0]);
}

export async function cancelBooking(userId: number, bookingId: number): Promise<Booking> {
  const booking = await getBookingById(userId, bookingId);
  if (booking.status === BOOKING_STATUS.CANCELLED) {
    throw new AppError('Đơn đặt phòng đã được hủy trước đó', 400);
  }
  if (booking.status === BOOKING_STATUS.COMPLETED) {
    throw new AppError('Không thể hủy đơn đặt phòng đã hoàn thành', 400);
  }

  await dbPool.query('UPDATE bookings SET status = ? WHERE id = ? AND user_id = ?', [
    BOOKING_STATUS.CANCELLED,
    bookingId,
    userId,
  ]);

  return getBookingById(userId, bookingId);
}
