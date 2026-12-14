import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

interface SeedRoom {
  roomType: string;
  price: number;
  supportsHourly?: boolean;
  hourlyPrice?: number;
  capacity: number;
  quantity: number;
  imageUrl: string;
}

interface SeedHotel {
  name: string;
  city: string;
  address: string;
  description: string;
  rating: number;
  thumbnailUrl: string;
  rooms: SeedRoom[];
  sampleReview?: { rating: number; comment: string };
}

const SEED_HOTELS: SeedHotel[] = [
  // ==================== 3 EXISTING CORE HOTELS ====================
  {
    name: 'Saigon Riverside Luxury Hotel',
    city: 'TP. Hồ Chí Minh',
    address: '12 Tôn Đức Thắng, Quận 1',
    description:
      'Khách sạn 5 sao bên sông Sài Gòn với hồ bơi vô cực, spa cao cấp và nhà hàng ẩm thực Á - Âu.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900&q=80',
    rooms: [
      {
        roomType: 'Deluxe River View',
        price: 2450000,
        supportsHourly: true,
        hourlyPrice: 350000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
      {
        roomType: 'Executive Suite',
        price: 4200000,
        capacity: 3,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
    sampleReview: {
      rating: 5,
      comment: 'Phòng sạch đẹp, view sông Sài Gòn rất tuyệt vời.',
    },
  },
  {
    name: 'Da Nang Oceanfront Resort',
    city: 'Đà Nẵng',
    address: '88 Võ Nguyên Giáp, Sơn Trà',
    description:
      'Khu nghỉ dưỡng sát biển Mỹ Khê với tầm nhìn đại dương, bãi biển riêng và không gian yên bình.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=900&q=80',
    rooms: [
      {
        roomType: 'Ocean Deluxe',
        price: 1950000,
        supportsHourly: true,
        hourlyPrice: 280000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
      },
      {
        roomType: 'Family Villa',
        price: 5500000,
        capacity: 4,
        quantity: 3,
        imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      },
    ],
  },
  {
    name: 'Hanoi Old Quarter Boutique Hotel',
    city: 'Hà Nội',
    address: '45 Hàng Bè, Hoàn Kiếm',
    description:
      'Khách sạn boutique phong cách Đông Dương ngay trung tâm Phố Cổ Hà Nội, cách Hồ Hoàn Kiếm 5 phút đi bộ.',
    rating: 4.6,
    thumbnailUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=900&q=80',
    rooms: [
      {
        roomType: 'Superior City View',
        price: 1250000,
        supportsHourly: true,
        hourlyPrice: 220000,
        capacity: 2,
        quantity: 15,
        imageUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&q=80',
      },
    ],
  },

  // ==================== 6 ULTRA-CHEAP HOURLY TEST STAYS (2.000đ - 5.000đ/giờ) ====================
  {
    name: 'Saigon Express Capsule – Nghỉ nhanh 1-2h',
    city: 'TP. Hồ Chí Minh',
    address: '104 Lê Lai, Quận 1',
    description:
      'Chỗ nghỉ mini hiện đại ngay trung tâm Quận 1, hỗ trợ thuê theo giờ linh hoạt, check-in tự động, Wi-Fi tốc độ cao và máy lạnh 24/7.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=900&q=80',
    rooms: [
      {
        roomType: 'Compact Rest Pod (Ưu đãi trải nghiệm)',
        price: 450000,
        supportsHourly: true,
        hourlyPrice: 2000,
        capacity: 2,
        quantity: 20,
        imageUrl: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80',
      },
      {
        roomType: 'Double Quick Studio',
        price: 650000,
        supportsHourly: true,
        hourlyPrice: 3000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&q=80',
      },
    ],
  },
  {
    name: 'Da Nang Han River Mini Studio – Ưu đãi trải nghiệm',
    city: 'Đà Nẵng',
    address: '28 Bạch Đằng, Hải Châu',
    description:
      'Studio tối giản view sông Hàn, lý tưởng để nghỉ trưa 1-3 giờ hoặc làm việc ngắn hạn giữa lịch trình công tác.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=900&q=80',
    rooms: [
      {
        roomType: 'Riverfront Quick Room',
        price: 490000,
        supportsHourly: true,
        hourlyPrice: 2000,
        capacity: 2,
        quantity: 15,
        imageUrl: 'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?w=800&q=80',
      },
      {
        roomType: 'Balcony Mini Loft',
        price: 720000,
        supportsHourly: true,
        hourlyPrice: 4000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
      },
    ],
  },
  {
    name: 'Hanoi Hoan Kiem Cozy Rest – Nghỉ nhanh 1-2h',
    city: 'Hà Nội',
    address: '19 Lý Thái Tổ, Hoàn Kiếm',
    description:
      'Khách sạn mini sạch sẽ cách Hồ Gươm 200m, nhận phòng theo giờ nhanh chóng, phù hợp khách chờ chuyến bay hoặc nghỉ trưa.',
    rating: 4.6,
    thumbnailUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80',
    rooms: [
      {
        roomType: 'Cozy Single / Couple',
        price: 520000,
        supportsHourly: true,
        hourlyPrice: 3000,
        capacity: 2,
        quantity: 18,
        imageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80',
      },
      {
        roomType: 'Deluxe Work & Rest',
        price: 780000,
        supportsHourly: true,
        hourlyPrice: 5000,
        capacity: 2,
        quantity: 8,
        imageUrl: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=800&q=80',
      },
    ],
  },
  {
    name: 'Da Lat Pine Breeze Pod – Ưu đãi trải nghiệm',
    city: 'Đà Lạt',
    address: '14 Nguyễn Chí Thanh, Phường 1',
    description:
      'Homestay mini ấm cúng ngay trung tâm chợ Đà Lạt, có dịch vụ nghỉ nhanh theo giờ kèm trà nóng miễn phí.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=900&q=80',
    rooms: [
      {
        roomType: 'Warm Wood Mini Room',
        price: 420000,
        supportsHourly: true,
        hourlyPrice: 2000,
        capacity: 2,
        quantity: 14,
        imageUrl: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800&q=80',
      },
      {
        roomType: 'Window View Studio',
        price: 620000,
        supportsHourly: true,
        hourlyPrice: 3000,
        capacity: 2,
        quantity: 8,
        imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80',
      },
    ],
  },
  {
    name: 'Nha Trang Beachside Quick Stay – Nghỉ nhanh 1-2h',
    city: 'Nha Trang',
    address: '52 Trần Phú, Lộc Thọ',
    description:
      'Khách sạn mini cách biển Trần Phú 1 phút đi bộ, cung cấp gói thuê phòng theo giờ giá trải nghiệm dành cho du khách tắm biển và nghỉ ngơi.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=900&q=80',
    rooms: [
      {
        roomType: 'Sea Breeze Quick Room',
        price: 480000,
        supportsHourly: true,
        hourlyPrice: 3000,
        capacity: 2,
        quantity: 16,
        imageUrl: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&q=80',
      },
      {
        roomType: 'Corner Ocean Mini Suite',
        price: 690000,
        supportsHourly: true,
        hourlyPrice: 4000,
        capacity: 3,
        quantity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=800&q=80',
      },
    ],
  },
  {
    name: 'Hoi An Lantern Mini Loft – Ưu đãi trải nghiệm',
    city: 'Hội An',
    address: '33 Trần Hưng Đạo, Minh An',
    description:
      'Không gian gác mái phong cách Phố Hội yên tĩnh, hỗ trợ đặt phòng theo giờ giá trải nghiệm ngay gần Chùa Cầu.',
    rating: 4.9,
    thumbnailUrl: 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?w=900&q=80',
    rooms: [
      {
        roomType: 'Lantern Mini Loft',
        price: 580000,
        supportsHourly: true,
        hourlyPrice: 5000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?w=800&q=80',
      },
    ],
  },

  // ==================== 16 NEW PREMIUM & BOUTIQUE HOTELS ACROSS 7 CITIES ====================
  // Đà Nẵng (3 more)
  {
    name: 'InterContinental Da Nang Sun Peninsula',
    city: 'Đà Nẵng',
    address: 'Bãi Bắc, Bán đảo Sơn Trà',
    description:
      'Khu nghỉ dưỡng 5 sao biểu tượng tọa lạc trên bán đảo Sơn Trà với kiến trúc Bill Bensley, bãi biển riêng và nhà hàng La Maison 1888.',
    rating: 4.9,
    thumbnailUrl: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=900&q=80',
    rooms: [
      {
        roomType: 'Resort Classic Ocean View',
        price: 7800000,
        capacity: 2,
        quantity: 8,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
      {
        roomType: 'Son Tra Terrace Suite',
        price: 11500000,
        capacity: 3,
        quantity: 4,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
    ],
  },
  {
    name: 'Hyatt Regency Danang Resort & Spa',
    city: 'Đà Nẵng',
    address: '05 Trường Sa, Ngũ Hành Sơn',
    description:
      'Resort biển đẳng cấp quốc tế với 5 hồ bơi ngoài trời, khu vui chơi trẻ em và spa trị liệu hướng biển Non Nước.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=900&q=80',
    rooms: [
      {
        roomType: 'King Ocean View',
        price: 4250000,
        supportsHourly: true,
        hourlyPrice: 450000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
      },
      {
        roomType: 'Two-Bedroom Residence',
        price: 7900000,
        capacity: 4,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      },
    ],
  },
  {
    name: 'Novotel Danang Premier Han River',
    city: 'Đà Nẵng',
    address: '36 Bạch Đằng, Hải Châu',
    description:
      'Khách sạn cao tầng sang trọng bên bờ Tây sông Hàn với hồ bơi vô cực ngoài trời và Sky36 rooftop bar.',
    rating: 4.6,
    thumbnailUrl: 'https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=900&q=80',
    rooms: [
      {
        roomType: 'Superior River View',
        price: 2150000,
        supportsHourly: true,
        hourlyPrice: 290000,
        capacity: 2,
        quantity: 14,
        imageUrl: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
      },
      {
        roomType: 'Executive Corner Suite',
        price: 3650000,
        capacity: 3,
        quantity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
    ],
  },

  // Hội An (2 more)
  {
    name: 'Anantara Hoi An Resort',
    city: 'Hội An',
    address: '01 Phạm Hồng Thái, Cẩm Châu',
    description:
      'Khu nghỉ dưỡng boutique ven sông Thu Bồn, chỉ vài phút đi bộ vào Phố cổ Hội An, mang đậm nét kiến trúc thuộc địa thanh lịch.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?w=900&q=80',
    rooms: [
      {
        roomType: 'Deluxe Balcony Room',
        price: 3400000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
      {
        roomType: 'River View Suite',
        price: 4950000,
        capacity: 3,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
  },
  {
    name: 'Silk Sense Hoi An River Resort',
    city: 'Hội An',
    address: '01 Đống Đa, Cẩm An',
    description:
      'Khu nghỉ dưỡng sinh thái không rác thải nhựa bên sông Cổ Cò, hồ bơi muối khoáng và xe đạp miễn phí ra biển An Bàng.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=900&q=80',
    rooms: [
      {
        roomType: 'Agora River View',
        price: 2300000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&q=80',
      },
      {
        roomType: 'Garden Pool Villa',
        price: 4600000,
        capacity: 4,
        quantity: 4,
        imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      },
    ],
  },

  // Hà Nội (2 more)
  {
    name: 'Sofitel Legend Metropole Hanoi',
    city: 'Hà Nội',
    address: '15 Ngô Quyền, Hoàn Kiếm',
    description:
      'Khách sạn di sản Pháp hơn 120 năm tuổi ngay trung tâm thủ đô, kết hợp vẻ đẹp cổ điển và dịch vụ thượng lưu.',
    rating: 4.9,
    thumbnailUrl: 'https://images.unsplash.com/photo-1549294413-26f195200c16?w=900&q=80',
    rooms: [
      {
        roomType: 'Premium Opera Wing',
        price: 6800000,
        capacity: 2,
        quantity: 8,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
      {
        roomType: 'Grand Prestige Suite',
        price: 12000000,
        capacity: 3,
        quantity: 3,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
  },
  {
    name: 'Lotte Hotel Hanoi',
    city: 'Hà Nội',
    address: '54 Liễu Giai, Ba Đình',
    description:
      'Tọa lạc trên các tầng cao nhất của tòa tháp Lotte Center với tầm nhìn toàn cảnh thành phố, hồ bơi 4 mùa và ẩm thực đỉnh cao.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1517840901100-8179e982acb7?w=900&q=80',
    rooms: [
      {
        roomType: 'Deluxe City Panorama',
        price: 3500000,
        supportsHourly: true,
        hourlyPrice: 400000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
      },
      {
        roomType: 'Club Junior Suite',
        price: 5400000,
        capacity: 3,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
  },

  // TP. Hồ Chí Minh (2 more)
  {
    name: 'Park Hyatt Saigon',
    city: 'TP. Hồ Chí Minh',
    address: '02 Công Trường Lam Sơn, Quận 1',
    description:
      'Khách sạn 5 sao kiến trúc Đông Dương đối diện Nhà hát Thành phố, hồ bơi sân vườn yên tĩnh và nhà hàng Square One.',
    rating: 4.9,
    thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900&q=80',
    rooms: [
      {
        roomType: 'Park King Room',
        price: 6200000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
      {
        roomType: 'Park Suite King',
        price: 9800000,
        capacity: 3,
        quantity: 4,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
  },
  {
    name: 'Fusion Original Saigon Centre',
    city: 'TP. Hồ Chí Minh',
    address: '65 Lê Lợi, Quận 1',
    description:
      'Khách sạn nghệ thuật đương đại tọa lạc trong trung tâm thương mại Saigon Centre, phong cách trẻ trung năng động.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=900&q=80',
    rooms: [
      {
        roomType: 'Original Deluxe',
        price: 2850000,
        supportsHourly: true,
        hourlyPrice: 360000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&q=80',
      },
      {
        roomType: 'Premium Corner View',
        price: 3900000,
        capacity: 2,
        quantity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800&q=80',
      },
    ],
  },

  // Đà Lạt (2 more)
  {
    name: 'Ana Mandara Villas Dalat Resort & Spa',
    city: 'Đà Lạt',
    address: 'Đường Lê Lai, Phường 5',
    description:
      'Quần thể 17 biệt thự Pháp cổ ẩn mình giữa đồi thông xanh mát, hồ bơi nước ấm ngoài trời và không gian lãng mạn.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=900&q=80',
    rooms: [
      {
        roomType: 'Le Petit Villa Room',
        price: 2950000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=800&q=80',
      },
      {
        roomType: 'Villa Studio Fireplace',
        price: 4100000,
        capacity: 3,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&q=80',
      },
    ],
  },
  {
    name: 'Dalat Palace Heritage Hotel',
    city: 'Đà Lạt',
    address: '02 Trần Phú, Phường 3',
    description:
      'Khách sạn 5 sao cổ điển nhìn trực diện ra Hồ Xuân Hương, khu vườn hoa hồng rộng lớn và kiến trúc sang trọng vượt thời gian.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=900&q=80',
    rooms: [
      {
        roomType: 'Superior Park View',
        price: 2650000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800&q=80',
      },
      {
        roomType: 'Luxury Lake View',
        price: 3850000,
        capacity: 2,
        quantity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
    ],
  },

  // Nha Trang (2 more)
  {
    name: 'Amiana Resort Nha Trang',
    city: 'Nha Trang',
    address: 'Phạm Văn Đồng, Vĩnh Hòa',
    description:
      'Khu nghỉ dưỡng 5 sao sở hữu hồ bơi nước mặn tự nhiên lớn nhất Việt Nam, bãi biển riêng và tầm nhìn tuyệt đẹp ra vịnh Nha Trang.',
    rating: 4.9,
    thumbnailUrl: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=900&q=80',
    rooms: [
      {
        roomType: 'Deluxe Garden View',
        price: 3300000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=800&q=80',
      },
      {
        roomType: 'Ocean Pool Villa',
        price: 7600000,
        capacity: 4,
        quantity: 4,
        imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
      },
    ],
  },
  {
    name: 'Sheraton Nha Trang Hotel & Spa',
    city: 'Nha Trang',
    address: '26-28 Trần Phú, Lộc Thọ',
    description:
      'Tất cả phòng đều có ban công hướng biển vịnh Nha Trang, hồ bơi vô cực tầng 6 và Altitude Rooftop Bar.',
    rating: 4.7,
    thumbnailUrl: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=900&q=80',
    rooms: [
      {
        roomType: 'Deluxe Ocean View',
        price: 2550000,
        supportsHourly: true,
        hourlyPrice: 320000,
        capacity: 2,
        quantity: 14,
        imageUrl: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=800&q=80',
      },
      {
        roomType: 'Junior Ocean Suite',
        price: 4400000,
        capacity: 3,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
  },

  // Phú Quốc (3 new)
  {
    name: 'JW Marriott Phu Quoc Emerald Bay',
    city: 'Phú Quốc',
    address: 'Bãi Khem, An Thới',
    description:
      'Khu nghỉ dưỡng 5 sao lấy cảm hứng từ ngôi trường đại học giả tưởng thế kỷ 19 ngay bên bãi Khem cát trắng mịn.',
    rating: 4.9,
    thumbnailUrl: 'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=900&q=80',
    rooms: [
      {
        roomType: 'Emerald Bay Front',
        price: 6900000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800&q=80',
      },
      {
        roomType: 'Turquoise Pool Villa',
        price: 13500000,
        capacity: 4,
        quantity: 3,
        imageUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80',
      },
    ],
  },
  {
    name: 'Salinda Resort Phu Quoc Island',
    city: 'Phú Quốc',
    address: 'Ấp Cửa Lấp, Dương Tơ',
    description:
      'Resort boutique sang trọng bên bãi Dài, nổi tiếng với bữa sáng rượu vang sủi, hồ bơi điện phân muối và hoàng hôn tuyệt mỹ.',
    rating: 4.8,
    thumbnailUrl: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?w=900&q=80',
    rooms: [
      {
        roomType: 'Deluxe Hill View',
        price: 3600000,
        capacity: 2,
        quantity: 10,
        imageUrl: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&q=80',
      },
      {
        roomType: 'Premium Sea View',
        price: 4900000,
        capacity: 2,
        quantity: 6,
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&q=80',
      },
    ],
  },
  {
    name: 'Sunset Beach Resort & Spa Phu Quoc',
    city: 'Phú Quốc',
    address: '100C/2 Trần Hưng Đạo, Dương Đông',
    description:
      'Khách sạn ven biển trung tâm Dương Đông có hồ bơi vô cực hướng biển, Sunset Beach Bar sôi động và thuận tiện di chuyển chợ đêm.',
    rating: 4.6,
    thumbnailUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&q=80',
    rooms: [
      {
        roomType: 'Ocean Panorama Deluxe',
        price: 1850000,
        supportsHourly: true,
        hourlyPrice: 250000,
        capacity: 2,
        quantity: 12,
        imageUrl: 'https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&q=80',
      },
      {
        roomType: 'Family Connecting Suite',
        price: 3200000,
        capacity: 4,
        quantity: 5,
        imageUrl: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=800&q=80',
      },
    ],
  },
];

async function main() {
  console.log('[SEED] Seeding database...');

  const customerPassword = await bcrypt.hash('123456', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  // 1. Upsert Users safely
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

  // 2. Idempotently seed all hotels & rooms (safe to re-run multiple times)
  let createdCount = 0;
  let updatedHourlyCount = 0;

  for (const item of SEED_HOTELS) {
    const existing = await prisma.hotel.findFirst({
      where: { name: item.name },
      include: { rooms: true },
    });

    if (!existing) {
      await prisma.hotel.create({
        data: {
          name: item.name,
          city: item.city,
          address: item.address,
          description: item.description,
          rating: item.rating,
          thumbnailUrl: item.thumbnailUrl,
          rooms: {
            create: item.rooms.map((r) => ({
              roomType: r.roomType,
              price: r.price,
              supportsHourly: Boolean(r.supportsHourly),
              hourlyPrice: r.supportsHourly ? (r.hourlyPrice ?? null) : null,
              capacity: r.capacity,
              quantity: r.quantity,
              images: {
                create: [{ imageUrl: r.imageUrl }],
              },
            })),
          },
          ...(item.sampleReview
            ? {
                reviews: {
                  create: [
                    {
                      userId: customer.id,
                      rating: item.sampleReview.rating,
                      comment: item.sampleReview.comment,
                    },
                  ],
                },
              }
            : {}),
        },
      });
      createdCount += 1;
    } else {
      // Backfill hourly flags on already-seeded rooms if missing
      for (const seedRoom of item.rooms) {
        if (!seedRoom.supportsHourly) continue;
        const matchedRoom = existing.rooms.find((r) => r.roomType === seedRoom.roomType);
        if (matchedRoom && !matchedRoom.supportsHourly) {
          await prisma.room.update({
            where: { id: matchedRoom.id },
            data: {
              supportsHourly: true,
              hourlyPrice: seedRoom.hourlyPrice ?? null,
            },
          });
          updatedHourlyCount += 1;
        }
      }
    }
  }

  console.log(
    `[SEED] Completed: ${createdCount} new hotels added, ${updatedHourlyCount} existing rooms updated with hourly support. Total catalog size: ${SEED_HOTELS.length} hotels.`,
  );
}

main()
  .catch((err) => {
    console.error('[SEED] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
