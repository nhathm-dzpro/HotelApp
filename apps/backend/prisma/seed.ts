import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('[SEED] Seeding database...');

  const customerPassword = await bcrypt.hash('123456', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  // 1. Seed Users (upsert to preserve existing data)
  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      fullName: 'Nguyen Van A',
      email: 'customer@example.com',
      password: customerPassword,
      phone: '0901234567',
      role: Role.customer,
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {
      password: adminPassword,
      role: Role.admin,
    },
    create: {
      fullName: 'Hotel Admin',
      email: 'admin@example.com',
      password: adminPassword,
      phone: '0909999999',
      role: Role.admin,
    },
  });

  // 2. Seed Hotels, Rooms, RoomImages & Reviews
  const existingHotels = await prisma.hotel.count();
  if (existingHotels === 0) {
    const saigonHotel = await prisma.hotel.create({
      data: {
        name: 'Saigon Riverside Luxury Hotel',
        city: 'TP. Hồ Chí Minh',
        address: '12 Tôn Đức Thắng, Quận 1',
        description:
          'Khách sạn 5 sao bên sông Sài Gòn với hồ bơi vô cực, spa cao cấp và nhà hàng ẩm thực Á - Âu.',
        rating: 4.8,
        thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
        rooms: {
          create: [
            {
              roomType: 'Deluxe River View',
              price: 2450000,
              capacity: 2,
              quantity: 10,
              images: {
                create: [
                  { imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800' },
                ],
              },
            },
            {
              roomType: 'Executive Suite',
              price: 4200000,
              capacity: 3,
              quantity: 5,
              images: {
                create: [
                  { imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800' },
                ],
              },
            },
          ],
        },
        reviews: {
          create: [
            {
              userId: customer.id,
              rating: 5,
              comment: 'Phòng sạch đẹp, view sông Sài Gòn rất tuyệt vời.',
            },
          ],
        },
      },
    });

    await prisma.hotel.create({
      data: {
        name: 'Da Nang Oceanfront Resort',
        city: 'Đà Nẵng',
        address: '88 Võ Nguyên Giáp, Sơn Trà',
        description:
          'Khu nghỉ dưỡng sát biển Mỹ Khê với tầm nhìn đại dương, bãi biển riêng và không gian yên bình.',
        rating: 4.7,
        thumbnailUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800',
        rooms: {
          create: [
            {
              roomType: 'Ocean Deluxe',
              price: 1950000,
              capacity: 2,
              quantity: 12,
              images: {
                create: [
                  { imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800' },
                ],
              },
            },
            {
              roomType: 'Family Villa',
              price: 5500000,
              capacity: 4,
              quantity: 3,
              images: {
                create: [
                  { imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800' },
                ],
              },
            },
          ],
        },
      },
    });

    await prisma.hotel.create({
      data: {
        name: 'Hanoi Old Quarter Boutique Hotel',
        city: 'Hà Nội',
        address: '45 Hàng Bè, Hoàn Kiếm',
        description:
          'Khách sạn boutique phong cách Đông Dương ngay trung tâm Phố Cổ Hà Nội, cách Hồ Hoàn Kiếm 5 phút đi bộ.',
        rating: 4.6,
        thumbnailUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800',
        rooms: {
          create: [
            {
              roomType: 'Superior City View',
              price: 1250000,
              capacity: 2,
              quantity: 15,
              images: {
                create: [
                  { imageUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800' },
                ],
              },
            },
          ],
        },
      },
    });

    console.log(`[SEED] Created hotels including ${saigonHotel.name}`);
  }

  console.log('[SEED] Completed successfully.');
}

main()
  .catch((err) => {
    console.error('[SEED] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
