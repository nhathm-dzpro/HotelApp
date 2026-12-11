import { Notification as PrismaNotification } from '@prisma/client';
import { AppNotification, NotificationListResponse } from '@hotel-booking/shared';
import { prisma } from '../config/prisma';

function mapNotification(record: PrismaNotification): AppNotification {
  return {
    id: record.id,
    userId: record.userId,
    title: record.title,
    message: record.message,
    type: record.type,
    isRead: record.isRead,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listUserNotifications(userId: number): Promise<NotificationListResponse> {
  const [records, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({
      where: { userId, isRead: false },
    }),
  ]);

  return {
    items: records.map(mapNotification),
    unreadCount,
  };
}

export async function markAllNotificationsRead(userId: number): Promise<{ unreadCount: number }> {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return { unreadCount: 0 };
}
