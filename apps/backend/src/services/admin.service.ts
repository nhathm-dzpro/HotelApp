import crypto from 'crypto';
import {
  BookingStatus as PrismaBookingStatus,
  PaymentStatus as PrismaPaymentStatus,
  Prisma,
  RefundStatus as PrismaRefundStatus,
  Role,
} from '@prisma/client';
import {
  AdminBookingItem,
  AdminCreateUserRequest,
  AdminDashboardResponse,
  AdminHotelItem,
  AdminHotelRequest,
  AdminPaymentConfigRequest,
  AdminPendingPaymentsResponse,
  AdminRecentBooking,
  AdminReviewItem,
  AdminRoomRequest,
  AdminUpdateBookingStatusRequest,
  AdminUpdateUserRequest,
  AdminUserItem,
  DashboardMonthlyStat,
  PaginatedResponse,
  PaymentConfigDTO,
  Room,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { AppError } from '../middlewares/error.middleware';
import { hashPassword } from '../utils/password';
import { formatBookingCode } from './booking.service';
import { normalizeAccountNameAscii, resolveActivePaymentConfig } from './payment.service';

const BOOKING_STATUS_VI: Record<PrismaBookingStatus, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

function getLastSixMonths(): { key: string; label: string; startDate: Date }[] {
  const now = new Date();
  const months: { key: string; label: string; startDate: Date }[] = [];

  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const key = `${year}-${String(month).padStart(2, '0')}`;
    const label = `Th${month}/${String(year).slice(-2)}`;
    months.push({ key, label, startDate: d });
  }

  return months;
}

function toYearMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function parsePositiveId(value: number, label: string): number {
  if (!Number.isInteger(value) || value <= 0) {
    throw new AppError(`${label} không hợp lệ`, 400);
  }
  return value;
}

export async function getAdminDashboard(): Promise<AdminDashboardResponse> {
  const lastSixMonths = getLastSixMonths();
  const rangeStart = lastSixMonths[0].startDate;

  const [
    paidRevenueAgg,
    totalBookings,
    totalHotels,
    totalCustomers,
    recentBookingsRaw,
    bookingsInWindow,
    paidPaymentsInWindow,
  ] = await Promise.all([
    prisma.payment.aggregate({
      where: { status: PrismaPaymentStatus.SUCCEEDED },
      _sum: { amount: true },
    }),
    prisma.booking.count(),
    prisma.hotel.count(),
    prisma.user.count({ where: { role: Role.customer } }),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            roomType: true,
            hotel: { select: { name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true },
        },
      },
    }),
    prisma.booking.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    prisma.payment.findMany({
      where: {
        status: PrismaPaymentStatus.SUCCEEDED,
        createdAt: { gte: rangeStart },
      },
      select: {
        amount: true,
        paidAt: true,
        createdAt: true,
      },
    }),
  ]);

  const bucketMap = new Map<string, DashboardMonthlyStat>();
  for (const m of lastSixMonths) {
    bucketMap.set(m.key, {
      month: m.key,
      label: m.label,
      revenue: 0,
      bookings: 0,
    });
  }

  for (const b of bookingsInWindow) {
    const key = toYearMonthKey(b.createdAt);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.bookings += 1;
    }
  }

  for (const p of paidPaymentsInWindow) {
    const refDate = p.paidAt ?? p.createdAt;
    const key = toYearMonthKey(refDate);
    const bucket = bucketMap.get(key);
    if (bucket) {
      bucket.revenue += Number(p.amount);
    }
  }

  const recentBookings: AdminRecentBooking[] = recentBookingsRaw.map((b) => {
    const primaryPayment =
      b.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED) ?? b.payments[0] ?? null;
    return {
      id: b.id,
      bookingCode: formatBookingCode(b.id),
      customerName: b.user.fullName,
      customerEmail: b.user.email,
      hotelName: b.room.hotel.name,
      roomType: b.room.roomType,
      checkIn: b.checkIn.toISOString().slice(0, 10),
      checkOut: b.checkOut.toISOString().slice(0, 10),
      totalPrice: Number(b.totalPrice),
      status: b.status,
      paymentStatus: primaryPayment?.status ?? null,
      createdAt: b.createdAt.toISOString(),
    };
  });

  return {
    summary: {
      totalRevenue: Number(paidRevenueAgg._sum.amount ?? 0),
      totalBookings,
      totalHotels,
      totalCustomers,
    },
    monthlyStats: Array.from(bucketMap.values()),
    recentBookings,
  };
}

// ==================== 1. BOOKINGS MANAGEMENT ====================

export async function listAdminBookings(params: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<AdminBookingItem>> {
  const page = Math.max(1, Number(params.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(params.limit ?? 10)));
  const skip = (page - 1) * limit;

  const where: Prisma.BookingWhereInput = {};

  if (params.status) {
    const s = params.status.trim().toLowerCase();
    if (
      s === PrismaBookingStatus.pending ||
      s === PrismaBookingStatus.confirmed ||
      s === PrismaBookingStatus.completed ||
      s === PrismaBookingStatus.cancelled
    ) {
      where.status = s;
    }
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    const numericIdMatch = q.replace(/^#?HB/i, '');
    const parsedId = /^\d+$/.test(numericIdMatch) ? Number(numericIdMatch) : undefined;

    where.OR = [
      ...(parsedId ? [{ id: parsedId }] : []),
      { user: { fullName: { contains: q } } },
      { user: { email: { contains: q } } },
      { room: { roomType: { contains: q } } },
      { room: { hotel: { name: { contains: q } } } },
    ];
  }

  const [total, records] = await Promise.all([
    prisma.booking.count({ where }),
    prisma.booking.findMany({
      where,
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true, provider: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    }),
  ]);

  const items: AdminBookingItem[] = records.map((b) => {
    const primaryPayment =
      b.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED) ?? b.payments[0] ?? null;
    return {
      id: b.id,
      bookingCode: formatBookingCode(b.id),
      customerName: b.user.fullName,
      customerEmail: b.user.email,
      hotelId: b.room.hotel.id,
      hotelName: b.room.hotel.name,
      roomId: b.room.id,
      roomType: b.room.roomType,
      guestsCount: b.guestsCount,
      checkIn: b.checkIn.toISOString().slice(0, 10),
      checkOut: b.checkOut.toISOString().slice(0, 10),
      totalPrice: Number(b.totalPrice),
      status: b.status,
      paymentStatus: primaryPayment?.status ?? null,
      paymentProvider: primaryPayment?.provider ?? null,
      createdAt: b.createdAt.toISOString(),
    };
  });

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function updateAdminBookingStatus(
  bookingId: number,
  input: AdminUpdateBookingStatusRequest,
): Promise<AdminBookingItem> {
  const id = parsePositiveId(bookingId, 'ID đơn đặt phòng');

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: { orderBy: { createdAt: 'desc' } },
      },
    });

    if (!existing) {
      throw new AppError('Không tìm thấy đơn đặt phòng', 404);
    }

    const nextStatus = input.status as PrismaBookingStatus;
    const succeededPayment = existing.payments.find(
      (p) => p.status === PrismaPaymentStatus.SUCCEEDED,
    );
    const pendingPayment = existing.payments.find(
      (p) => p.status === PrismaPaymentStatus.PENDING,
    );

    if (nextStatus === PrismaBookingStatus.cancelled && succeededPayment) {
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
      const remaining = succeededPayment.amount - alreadyRefunded;
      if (remaining > 0 && alreadyRefunded + remaining <= succeededPayment.amount) {
        const refundKey = `rfnd_admin_b${existing.id}_p${succeededPayment.id}`;
        const existingRefund = await tx.refund.findUnique({
          where: { idempotencyKey: refundKey },
        });
        if (!existingRefund) {
          await tx.refund.create({
            data: {
              paymentId: succeededPayment.id,
              providerRefundId: `RF_${crypto.randomUUID().replace(/-/g, '').slice(0, 14).toUpperCase()}`,
              amount: remaining,
              currency: succeededPayment.currency,
              status: PrismaRefundStatus.SUCCEEDED,
              reason: 'Quản trị viên hủy đơn đặt phòng',
              idempotencyKey: refundKey,
            },
          });
        }
      }
    } else if (
      (nextStatus === PrismaBookingStatus.confirmed ||
        nextStatus === PrismaBookingStatus.completed) &&
      pendingPayment &&
      !succeededPayment
    ) {
      await tx.payment.update({
        where: { id: pendingPayment.id },
        data: { status: PrismaPaymentStatus.SUCCEEDED, paidAt: new Date() },
      });
    }

    const saved = await tx.booking.update({
      where: { id },
      data: { status: nextStatus },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true, provider: true },
        },
      },
    });

    const bookingCode = formatBookingCode(saved.id);
    const hotelName = saved.room.hotel.name;
    const statusLabel = BOOKING_STATUS_VI[nextStatus];
    const notifType =
      nextStatus === PrismaBookingStatus.cancelled ? 'booking_cancelled' : 'booking_confirmed';

    await tx.notification.create({
      data: {
        userId: saved.userId,
        title: `Đơn ${bookingCode}: ${statusLabel}`,
        message: `Quản trị viên đã cập nhật trạng thái đơn đặt phòng ${bookingCode} tại ${hotelName} sang "${statusLabel}".`,
        type: notifType,
      },
    });

    return saved;
  });

  const primaryPayment =
    updated.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED) ??
    updated.payments[0] ??
    null;

  return {
    id: updated.id,
    bookingCode: formatBookingCode(updated.id),
    customerName: updated.user.fullName,
    customerEmail: updated.user.email,
    hotelId: updated.room.hotel.id,
    hotelName: updated.room.hotel.name,
    roomId: updated.room.id,
    roomType: updated.room.roomType,
    guestsCount: updated.guestsCount,
    checkIn: updated.checkIn.toISOString().slice(0, 10),
    checkOut: updated.checkOut.toISOString().slice(0, 10),
    totalPrice: Number(updated.totalPrice),
    status: updated.status,
    paymentStatus: primaryPayment?.status ?? null,
    paymentProvider: primaryPayment?.provider ?? null,
    createdAt: updated.createdAt.toISOString(),
  };
}

// ==================== 2. HOTELS & ROOMS MANAGEMENT ====================

function mapAdminHotel(
  h: Prisma.HotelGetPayload<{
    include: {
      rooms: { include: { images: true } };
      _count: { select: { rooms: true; reviews: true } };
    };
  }>,
): AdminHotelItem {
  const prices = h.rooms.map((r) => Number(r.price));
  const minPrice = prices.length > 0 ? Math.min(...prices) : undefined;
  const rooms: Room[] = h.rooms.map((r) => ({
    id: r.id,
    hotelId: r.hotelId,
    roomType: r.roomType,
    price: Number(r.price),
    supportsHourly: r.supportsHourly,
    hourlyPrice: r.hourlyPrice !== null ? Number(r.hourlyPrice) : null,
    capacity: r.capacity,
    quantity: r.quantity,
    images: r.images.map((img) => ({
      id: img.id,
      roomId: img.roomId,
      imageUrl: img.imageUrl,
    })),
  }));

  return {
    id: h.id,
    name: h.name,
    city: h.city,
    address: h.address,
    description: h.description,
    rating: Number(h.rating),
    thumbnailUrl: h.thumbnailUrl,
    roomsCount: h._count.rooms,
    reviewsCount: h._count.reviews,
    minPrice,
    rooms,
    createdAt: h.createdAt.toISOString(),
  };
}

export async function listAdminHotels(params: {
  search?: string;
  city?: string;
  minRating?: number;
}): Promise<AdminHotelItem[]> {
  const where: Prisma.HotelWhereInput = {};

  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { name: { contains: q } },
      { city: { contains: q } },
      { address: { contains: q } },
    ];
  }

  if (params.city && params.city.trim()) {
    where.city = params.city.trim();
  }

  if (params.minRating !== undefined && !Number.isNaN(params.minRating)) {
    where.rating = { gte: Number(params.minRating) };
  }

  const hotels = await prisma.hotel.findMany({
    where,
    include: {
      rooms: {
        include: { images: true },
        orderBy: { price: 'asc' },
      },
      _count: { select: { rooms: true, reviews: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return hotels.map(mapAdminHotel);
}

export async function createAdminHotel(input: AdminHotelRequest): Promise<AdminHotelItem> {
  const created = await prisma.hotel.create({
    data: {
      name: input.name,
      city: input.city,
      address: input.address,
      description: input.description || null,
      rating: input.rating ?? 4.5,
      thumbnailUrl: input.thumbnailUrl || null,
    },
    include: {
      rooms: { include: { images: true } },
      _count: { select: { rooms: true, reviews: true } },
    },
  });

  return mapAdminHotel(created);
}

export async function updateAdminHotel(
  hotelId: number,
  input: AdminHotelRequest,
): Promise<AdminHotelItem> {
  const id = parsePositiveId(hotelId, 'ID khách sạn');
  const existing = await prisma.hotel.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  const updated = await prisma.hotel.update({
    where: { id },
    data: {
      name: input.name,
      city: input.city,
      address: input.address,
      description: input.description || null,
      rating: input.rating ?? 4.5,
      thumbnailUrl: input.thumbnailUrl || null,
    },
    include: {
      rooms: { include: { images: true }, orderBy: { price: 'asc' } },
      _count: { select: { rooms: true, reviews: true } },
    },
  });

  return mapAdminHotel(updated);
}

export async function deleteAdminHotel(hotelId: number): Promise<{ deletedId: number }> {
  const id = parsePositiveId(hotelId, 'ID khách sạn');
  const existing = await prisma.hotel.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  await prisma.hotel.delete({ where: { id } });
  return { deletedId: id };
}

export async function createAdminRoom(hotelId: number, input: AdminRoomRequest): Promise<Room> {
  const id = parsePositiveId(hotelId, 'ID khách sạn');
  const hotel = await prisma.hotel.findUnique({ where: { id }, select: { id: true } });
  if (!hotel) {
    throw new AppError('Không tìm thấy khách sạn', 404);
  }

  const created = await prisma.room.create({
    data: {
      hotelId: id,
      roomType: input.roomType,
      price: input.price,
      capacity: input.capacity,
      quantity: input.quantity,
      ...(input.imageUrl
        ? {
            images: {
              create: [{ imageUrl: input.imageUrl }],
            },
          }
        : {}),
    },
    include: { images: true },
  });

  return {
    id: created.id,
    hotelId: created.hotelId,
    roomType: created.roomType,
    price: Number(created.price),
    supportsHourly: created.supportsHourly,
    hourlyPrice: created.hourlyPrice !== null ? Number(created.hourlyPrice) : null,
    capacity: created.capacity,
    quantity: created.quantity,
    images: created.images.map((img) => ({
      id: img.id,
      roomId: img.roomId,
      imageUrl: img.imageUrl,
    })),
  };
}

export async function updateAdminRoom(roomId: number, input: AdminRoomRequest): Promise<Room> {
  const id = parsePositiveId(roomId, 'ID phòng');
  const existing = await prisma.room.findUnique({
    where: { id },
    include: { images: true },
  });
  if (!existing) {
    throw new AppError('Không tìm thấy loại phòng', 404);
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.imageUrl !== undefined) {
      if (input.imageUrl) {
        if (existing.images.length > 0) {
          await tx.roomImage.update({
            where: { id: existing.images[0].id },
            data: { imageUrl: input.imageUrl },
          });
        } else {
          await tx.roomImage.create({
            data: { roomId: id, imageUrl: input.imageUrl },
          });
        }
      }
    }

    return tx.room.update({
      where: { id },
      data: {
        roomType: input.roomType,
        price: input.price,
        capacity: input.capacity,
        quantity: input.quantity,
      },
      include: { images: true },
    });
  });

  return {
    id: updated.id,
    hotelId: updated.hotelId,
    roomType: updated.roomType,
    price: Number(updated.price),
    supportsHourly: updated.supportsHourly,
    hourlyPrice: updated.hourlyPrice !== null ? Number(updated.hourlyPrice) : null,
    capacity: updated.capacity,
    quantity: updated.quantity,
    images: updated.images.map((img) => ({
      id: img.id,
      roomId: img.roomId,
      imageUrl: img.imageUrl,
    })),
  };
}

export async function deleteAdminRoom(roomId: number): Promise<{ deletedId: number }> {
  const id = parsePositiveId(roomId, 'ID phòng');
  const existing = await prisma.room.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Không tìm thấy loại phòng', 404);
  }

  await prisma.room.delete({ where: { id } });
  return { deletedId: id };
}

// ==================== 3. USERS MANAGEMENT ====================

export async function listAdminUsers(params: {
  role?: string;
  search?: string;
}): Promise<AdminUserItem[]> {
  const where: Prisma.UserWhereInput = {};

  if (params.role) {
    const r = params.role.trim().toLowerCase();
    if (r === Role.admin || r === Role.customer) {
      where.role = r;
    }
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { fullName: { contains: q } },
      { email: { contains: q } },
      { phone: { contains: q } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    include: {
      _count: { select: { bookings: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return users.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    role: u.role,
    bookingsCount: u._count.bookings,
    createdAt: u.createdAt.toISOString(),
  }));
}

export async function createAdminUser(input: AdminCreateUserRequest): Promise<AdminUserItem> {
  const fullName = (input.fullName ?? input.name ?? '').trim();
  if (fullName.length < 2) {
    throw new AppError('Họ tên phải có ít nhất 2 ký tự', 400);
  }

  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    throw new AppError('Email này đã được sử dụng bởi tài khoản khác', 409);
  }

  const hashedPassword = await hashPassword(input.password);
  const created = await prisma.user.create({
    data: {
      fullName,
      email,
      password: hashedPassword,
      phone: input.phone?.trim() ? input.phone.trim() : null,
      role: input.role as Role,
    },
    include: {
      _count: { select: { bookings: true } },
    },
  });

  return {
    id: created.id,
    fullName: created.fullName,
    email: created.email,
    phone: created.phone,
    role: created.role,
    bookingsCount: created._count.bookings,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function updateAdminUser(
  currentAdminId: number,
  targetUserId: number,
  input: AdminUpdateUserRequest,
): Promise<AdminUserItem> {
  const id = parsePositiveId(targetUserId, 'ID người dùng');

  if (currentAdminId === id && input.role !== Role.admin) {
    throw new AppError('Không thể tự hạ quyền Admin của chính tài khoản đang đăng nhập', 400);
  }

  const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Không tìm thấy người dùng', 404);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      fullName: input.fullName,
      phone: input.phone ? input.phone : null,
      role: input.role as Role,
    },
    include: {
      _count: { select: { bookings: true } },
    },
  });

  return {
    id: updated.id,
    fullName: updated.fullName,
    email: updated.email,
    phone: updated.phone,
    role: updated.role,
    bookingsCount: updated._count.bookings,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function deleteAdminUser(
  currentAdminId: number,
  targetUserId: number,
): Promise<{ deletedId: number }> {
  const id = parsePositiveId(targetUserId, 'ID người dùng');

  if (currentAdminId === id) {
    throw new AppError('Không thể tự xóa tài khoản đang đăng nhập', 400);
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      _count: {
        select: {
          bookings: true,
          reviews: true,
        },
      },
    },
  });

  if (!existing) {
    throw new AppError('Không tìm thấy người dùng', 404);
  }

  if (existing._count.bookings > 0 || existing._count.reviews > 0) {
    throw new AppError(
      'Không thể xóa người dùng đã có đơn đặt phòng hoặc đánh giá',
      400,
    );
  }

  try {
    await prisma.user.delete({ where: { id } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      throw new AppError(
        'Không thể xóa người dùng đã có dữ liệu liên quan (đơn đặt phòng, đánh giá...)',
        400,
      );
    }
    throw err;
  }

  return { deletedId: id };
}

// ==================== 4. REVIEWS MANAGEMENT ====================

export async function listAdminReviews(params: {
  rating?: number;
  hotelId?: number;
  search?: string;
}): Promise<AdminReviewItem[]> {
  const where: Prisma.ReviewWhereInput = {};

  if (params.rating !== undefined && !Number.isNaN(params.rating)) {
    where.rating = Number(params.rating);
  }

  if (params.hotelId !== undefined && !Number.isNaN(params.hotelId)) {
    where.hotelId = Number(params.hotelId);
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { comment: { contains: q } },
      { user: { fullName: { contains: q } } },
      { hotel: { name: { contains: q } } },
    ];
  }

  const reviews = await prisma.review.findMany({
    where,
    include: {
      user: { select: { fullName: true, email: true } },
      hotel: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  return reviews.map((r) => ({
    id: r.id,
    userId: r.userId,
    userName: r.user.fullName,
    userEmail: r.user.email,
    hotelId: r.hotelId,
    hotelName: r.hotel.name,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function deleteAdminReview(reviewId: number): Promise<{
  deletedId: number;
  hotelId: number;
  hotelRating: number;
  reviewCount: number;
}> {
  const id = parsePositiveId(reviewId, 'ID đánh giá');

  return prisma.$transaction(async (tx) => {
    const existing = await tx.review.findUnique({
      where: { id },
      select: { id: true, hotelId: true },
    });

    if (!existing) {
      throw new AppError('Không tìm thấy đánh giá', 404);
    }

    await tx.review.delete({ where: { id } });

    const aggregate = await tx.review.aggregate({
      where: { hotelId: existing.hotelId },
      _avg: { rating: true },
      _count: { id: true },
    });

    const hotelRating = aggregate._avg.rating
      ? Number(aggregate._avg.rating.toFixed(1))
      : 0;
    const reviewCount = aggregate._count.id;

    await tx.hotel.update({
      where: { id: existing.hotelId },
      data: { rating: hotelRating },
    });

    return {
      deletedId: id,
      hotelId: existing.hotelId,
      hotelRating,
      reviewCount,
    };
  });
}

// ==================== 5. PAYMENT CONFIG (VIETQR) & PENDING PAYMENTS ====================

export async function getAdminPaymentConfig(): Promise<PaymentConfigDTO> {
  const active = await resolveActivePaymentConfig();
  if (!active) {
    return {
      id: 1,
      bankId: '',
      accountNumber: '',
      accountName: '',
      isConfigured: false,
      updatedAt: null,
    };
  }
  return {
    id: 1,
    bankId: active.bankId,
    accountNumber: active.accountNumber,
    accountName: active.accountName,
    isConfigured: true,
    updatedAt: active.updatedAt,
  };
}

export async function upsertAdminPaymentConfig(
  input: AdminPaymentConfigRequest,
): Promise<PaymentConfigDTO> {
  const bankId = input.bankId.trim().toUpperCase();
  const accountNumber = input.accountNumber.trim();
  const accountName = normalizeAccountNameAscii(input.accountName);

  if (accountName.length < 2) {
    throw new AppError('Tên chủ tài khoản không hợp lệ', 400);
  }

  const saved = await prisma.paymentConfig.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      bankId,
      accountNumber,
      accountName,
    },
    update: {
      bankId,
      accountNumber,
      accountName,
    },
  });

  return {
    id: saved.id,
    bankId: saved.bankId,
    accountNumber: saved.accountNumber,
    accountName: saved.accountName,
    isConfigured: true,
    updatedAt: saved.updatedAt.toISOString(),
  };
}

export async function listAdminPendingPayments(): Promise<AdminPendingPaymentsResponse> {
  // Count & list bookings that are PAID (SUCCEEDED) and waiting for Admin room approval (pending)
  const records = await prisma.booking.findMany({
    where: {
      status: PrismaBookingStatus.pending,
      payments: {
        some: {
          status: PrismaPaymentStatus.SUCCEEDED,
        },
      },
    },
    include: {
      user: { select: { fullName: true, email: true } },
      room: {
        select: {
          id: true,
          roomType: true,
          hotel: { select: { id: true, name: true } },
        },
      },
      payments: {
        orderBy: { createdAt: 'desc' },
        select: { status: true, provider: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  const items: AdminBookingItem[] = records.map((b) => {
    const primaryPayment =
      b.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED) ?? b.payments[0] ?? null;
    return {
      id: b.id,
      bookingCode: formatBookingCode(b.id),
      customerName: b.user.fullName,
      customerEmail: b.user.email,
      hotelId: b.room.hotel.id,
      hotelName: b.room.hotel.name,
      roomId: b.room.id,
      roomType: b.room.roomType,
      guestsCount: b.guestsCount,
      checkIn: b.checkIn.toISOString().slice(0, 10),
      checkOut: b.checkOut.toISOString().slice(0, 10),
      totalPrice: Number(b.totalPrice),
      status: b.status,
      paymentStatus: primaryPayment?.status ?? null,
      paymentProvider: primaryPayment?.provider ?? null,
      createdAt: b.createdAt.toISOString(),
    };
  });

  return {
    count: items.length,
    items,
  };
}

export async function approveAdminBooking(bookingId: number): Promise<AdminBookingItem> {
  const id = parsePositiveId(bookingId, 'ID đơn đặt phòng');

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true, provider: true },
        },
      },
    });

    if (!existing) {
      throw new AppError('Không tìm thấy đơn đặt phòng', 404);
    }
    if (existing.status === PrismaBookingStatus.cancelled) {
      throw new AppError('Không thể duyệt đơn đặt phòng đã bị hủy', 400);
    }

    const saved = await tx.booking.update({
      where: { id },
      data: { status: PrismaBookingStatus.confirmed },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true, provider: true },
        },
      },
    });

    const bookingCode = formatBookingCode(saved.id);
    const hotelName = saved.room.hotel.name;

    await tx.notification.create({
      data: {
        userId: saved.userId,
        title: 'Đặt phòng đã được duyệt!',
        message: `Khách sạn ${hotelName} đã duyệt đơn đặt phòng ${bookingCode} của bạn. Chúc bạn có kỳ nghỉ tuyệt vời!`,
        type: 'booking_confirmed',
      },
    });

    return saved;
  });

  const primaryPayment =
    updated.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED) ??
    updated.payments[0] ??
    null;

  return {
    id: updated.id,
    bookingCode: formatBookingCode(updated.id),
    customerName: updated.user.fullName,
    customerEmail: updated.user.email,
    hotelId: updated.room.hotel.id,
    hotelName: updated.room.hotel.name,
    roomId: updated.room.id,
    roomType: updated.room.roomType,
    guestsCount: updated.guestsCount,
    checkIn: updated.checkIn.toISOString().slice(0, 10),
    checkOut: updated.checkOut.toISOString().slice(0, 10),
    totalPrice: Number(updated.totalPrice),
    status: updated.status,
    paymentStatus: primaryPayment?.status ?? null,
    paymentProvider: primaryPayment?.provider ?? null,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function confirmAdminBookingPayment(bookingId: number): Promise<AdminBookingItem> {
  const id = parsePositiveId(bookingId, 'ID đơn đặt phòng');

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.booking.findUnique({
      where: { id },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          include: { attempts: { orderBy: { attemptNumber: 'desc' } } },
        },
      },
    });

    if (!existing) {
      throw new AppError('Không tìm thấy đơn đặt phòng', 404);
    }
    if (existing.status === PrismaBookingStatus.cancelled) {
      throw new AppError('Không thể xác nhận thanh toán cho đơn đã bị hủy', 400);
    }

    const now = new Date();
    const amount = Math.round(Number(existing.totalPrice));
    const orderCode = `HOTEL${existing.id}`;
    const providerRef = `ADMIN_VQR_${existing.id}_${Date.now()}`;

    const succeededPayment = existing.payments.find(
      (p) => p.status === PrismaPaymentStatus.SUCCEEDED,
    );
    const latestPayment = existing.payments[0] ?? null;

    if (!succeededPayment) {
      if (latestPayment) {
        const nextAttempt =
          latestPayment.attempts.reduce((max, a) => Math.max(max, a.attemptNumber), 0) + 1;
        await tx.paymentAttempt.create({
          data: {
            paymentId: latestPayment.id,
            attemptNumber: nextAttempt,
            providerReference: providerRef,
            status: 'SUCCEEDED',
            startedAt: now,
            completedAt: now,
          },
        });
        await tx.payment.update({
          where: { id: latestPayment.id },
          data: {
            status: PrismaPaymentStatus.SUCCEEDED,
            providerPaymentId: providerRef,
            paidAt: now,
          },
        });
      } else {
        const createdPayment = await tx.payment.create({
          data: {
            bookingId: existing.id,
            amount,
            currency: 'VND',
            provider: 'VIETQR',
            paymentMethodName: 'VietQR Chuyển khoản',
            transactionRef: orderCode,
            providerPaymentId: providerRef,
            idempotencyKey: `admin_confirm_b${existing.id}_${Date.now()}`,
            status: PrismaPaymentStatus.SUCCEEDED,
            paidAt: now,
          },
        });
        await tx.paymentAttempt.create({
          data: {
            paymentId: createdPayment.id,
            attemptNumber: 1,
            providerReference: providerRef,
            status: 'SUCCEEDED',
            startedAt: now,
            completedAt: now,
          },
        });
      }
    }

    const saved = await tx.booking.update({
      where: { id },
      data: { status: PrismaBookingStatus.confirmed },
      include: {
        user: { select: { fullName: true, email: true } },
        room: {
          select: {
            id: true,
            roomType: true,
            hotel: { select: { id: true, name: true } },
          },
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          select: { status: true, provider: true },
        },
      },
    });

    const bookingCode = formatBookingCode(saved.id);
    const hotelName = saved.room.hotel.name;

    await tx.notification.create({
      data: {
        userId: saved.userId,
        title: 'Thanh toán thành công!',
        message: `Đơn đặt phòng ${bookingCode} tại ${hotelName} (${amount.toLocaleString('vi-VN')} ₫) đã được xác nhận thanh toán qua VietQR.`,
        type: 'booking_confirmed',
      },
    });

    return saved;
  });

  const primaryPayment =
    updated.payments.find((p) => p.status === PrismaPaymentStatus.SUCCEEDED) ??
    updated.payments[0] ??
    null;

  return {
    id: updated.id,
    bookingCode: formatBookingCode(updated.id),
    customerName: updated.user.fullName,
    customerEmail: updated.user.email,
    hotelId: updated.room.hotel.id,
    hotelName: updated.room.hotel.name,
    roomId: updated.room.id,
    roomType: updated.room.roomType,
    guestsCount: updated.guestsCount,
    checkIn: updated.checkIn.toISOString().slice(0, 10),
    checkOut: updated.checkOut.toISOString().slice(0, 10),
    totalPrice: Number(updated.totalPrice),
    status: updated.status,
    paymentStatus: primaryPayment?.status ?? null,
    paymentProvider: primaryPayment?.provider ?? null,
    createdAt: updated.createdAt.toISOString(),
  };
}
