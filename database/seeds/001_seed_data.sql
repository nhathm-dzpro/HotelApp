-- Seed 001: Sample data for Hotel Booking App
USE hotel_booking;

-- Sample Users (password: "123456" hashed with bcryptjs cost 10)
INSERT INTO users (full_name, email, password_hash, phone, role) VALUES
('Nguyen Van A', 'customer@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0901234567', 'customer'),
('Admin Hotel', 'admin@example.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', '0909999999', 'admin');

-- Sample Hotels
INSERT INTO hotels (name, description, address, city, country, star_rating, average_rating, review_count, price_per_night_from, thumbnail_url, images, amenities) VALUES
(
  'Saigon Riverside Luxury Hotel',
  'Khách sạn 5 sao bên sông Sài Gòn với hồ bơi vô cực, spa cao cấp và nhà hàng ẩm thực Á - Âu.',
  '12 Tôn Đức Thắng, Quận 1',
  'TP. Hồ Chí Minh',
  'Vietnam',
  5,
  4.80,
  124,
  2450000.00,
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
  JSON_ARRAY(
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800'
  ),
  JSON_ARRAY('Wi-Fi miễn phí', 'Hồ bơi vô cực', 'Spa', 'Phòng gym', 'Nhà hàng', 'Đưa đón sân bay')
),
(
  'Da Nang Oceanfront Resort',
  'Khu nghỉ dưỡng sát biển Mỹ Khê với tầm nhìn đại dương, bãi biển riêng và không gian yên bình.',
  '88 Võ Nguyên Giáp, Sơn Trà',
  'Đà Nẵng',
  'Vietnam',
  5,
  4.70,
  98,
  1950000.00,
  'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800',
  JSON_ARRAY(
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800',
    'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800'
  ),
  JSON_ARRAY('Bãi biển riêng', 'Wi-Fi miễn phí', 'Hồ bơi ngoài trời', 'Buffet sáng', 'Bar biển')
),
(
  'Hanoi Old Quarter Boutique Hotel',
  'Khách sạn boutique phong cách Đông Dương ngay trung tâm Phố Cổ Hà Nội, cách Hồ Hoàn Kiếm 5 phút đi bộ.',
  '45 Hàng Bè, Hoàn Kiếm',
  'Hà Nội',
  'Vietnam',
  4,
  4.60,
  76,
  1250000.00,
  'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800',
  JSON_ARRAY(
    'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800'
  ),
  JSON_ARRAY('Wi-Fi miễn phí', 'Lễ tân 24/7', 'Buffet sáng', 'Dịch vụ tour')
);

-- Sample Rooms
INSERT INTO rooms (hotel_id, name, description, price_per_night, capacity, bed_type, size_sqm, total_rooms, image_url, amenities, is_available) VALUES
(1, 'Deluxe River View', 'Phòng rộng rãi hướng sông Sài Gòn, bồn tắm riêng.', 2450000.00, 2, '1 Giường King', 38, 10, 'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=800', JSON_ARRAY('Bồn tắm', 'Ban công', 'TV 55 inch', 'Minibar'), TRUE),
(1, 'Executive Suite', 'Suite hạng sang kèm phòng khách riêng và đặc quyền Lounge.', 4200000.00, 3, '1 Giường King + Sofa Bed', 65, 5, 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800', JSON_ARRAY('Phòng khách', 'Bồn tắm', 'Executive Lounge', 'Máy pha cà phê'), TRUE),
(2, 'Ocean Deluxe', 'Phòng hướng biển trực diện kèm ban công lớn.', 1950000.00, 2, '1 Giường Queen', 42, 12, 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800', JSON_ARRAY('Hướng biển', 'Ban công', 'Wi-Fi', 'Điều hòa'), TRUE),
(2, 'Family Villa', 'Biệt thự 2 phòng ngủ phù hợp gia đình, có hồ bơi riêng.', 5500000.00, 4, '2 Giường King', 110, 3, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800', JSON_ARRAY('Hồ bơi riêng', 'Bếp nhỏ', '2 Phòng ngủ', 'Bãi biển riêng'), TRUE),
(3, 'Superior City View', 'Phòng ấm cúng nhìn ra Phố Cổ Hà Nội.', 1250000.00, 2, '2 Giường đơn', 28, 15, 'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800', JSON_ARRAY('Wi-Fi', 'TV thông minh', 'Bàn làm việc'), TRUE);
