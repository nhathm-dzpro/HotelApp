import { PaymentStatus as PrismaPaymentStatus, Role } from '@prisma/client';
import {
  AdminDashboardResponse,
  AdminRecentBooking,
  DashboardMonthlyStat,
} from '@hotel-booking/shared';
import { prisma } from '../config/prisma';
import { formatBookingCode } from './booking.service';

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
      where: { status: PrismaPaymentStatus.paid },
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
        payment: { select: { status: true } },
      },
    }),
    prisma.booking.findMany({
      where: { createdAt: { gte: rangeStart } },
      select: { createdAt: true },
    }),
    prisma.payment.findMany({
      where: {
        status: PrismaPaymentStatus.paid,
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

  const recentBookings: AdminRecentBooking[] = recentBookingsRaw.map((b) => ({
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
    paymentStatus: b.payment?.status ?? null,
    createdAt: b.createdAt.toISOString(),
  }));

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
