# API Specification — Hotel Booking Backend

Base URL: `http://localhost:3000/api/v1`

## Format phản hồi chuẩn
```json
{
  "success": true,
  "message": "Thành công",
  "data": {}
}
```

## Endpoints

### 1. Health Check
- `GET /health` — Kiểm tra trạng thái API.

### 2. Auth
- `POST /auth/register` — Đăng ký tài khoản (`fullName`, `email`, `password`, `phone?`).
- `POST /auth/login` — Đăng nhập (`email`, `password`), trả về `user` và `accessToken`.

### 3. Users (Yêu cầu `Authorization: Bearer <token>`)
- `GET /users/me` — Lấy thông tin tài khoản hiện tại.

### 4. Hotels
- `GET /hotels` — Lấy danh sách khách sạn (hỗ trợ query: `search`, `city`, `minPrice`, `maxPrice`, `starRating`, `page`, `limit`).
- `GET /hotels/:id` — Lấy chi tiết khách sạn kèm danh sách phòng (`rooms`).

### 5. Bookings (Yêu cầu `Authorization: Bearer <token>`)
- `GET /bookings` — Lấy danh sách đơn đặt phòng của người dùng hiện tại.
- `POST /bookings` — Tạo đơn đặt phòng mới (`hotelId`, `roomId`, `checkInDate`, `checkOutDate`, `guests`, `specialRequests?`).
- `PATCH /bookings/:id/cancel` — Hủy đơn đặt phòng.
