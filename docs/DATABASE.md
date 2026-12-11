# Database Design — Hotel Booking App (MySQL 8.0)

## Danh sách bảng chính

| Bảng | Mô tả | Khóa chính | Khóa ngoại |
| :--- | :--- | :--- | :--- |
| `users` | Thông tin tài khoản người dùng | `id` | — |
| `hotels` | Thông tin khách sạn, ảnh, tiện ích (JSON) | `id` | — |
| `rooms` | Các loại phòng thuộc từng khách sạn | `id` | `hotel_id -> hotels.id` |
| `bookings` | Đơn đặt phòng của người dùng | `id` | `user_id -> users.id`, `hotel_id -> hotels.id`, `room_id -> rooms.id` |
| `reviews` | Đánh giá khách sạn sau khi lưu trú | `id` | `user_id -> users.id`, `hotel_id -> hotels.id`, `booking_id -> bookings.id` |

## File SQL liên quan
- `database/schema.sql`: Toàn bộ DDL khởi tạo database và bảng.
- `database/migrations/001_init_tables.sql`: Migration khởi tạo bảng.
- `database/seeds/001_seed_data.sql`: Dữ liệu mẫu (2 tài khoản, 3 khách sạn, 5 phòng).
