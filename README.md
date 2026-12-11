# Hotel Booking App — Ứng dụng Đặt phòng Khách sạn Đa nền tảng

Đồ án môn **Phát triển Ứng dụng Đa nền tảng** — xây dựng hệ thống đặt phòng khách sạn hoàn chỉnh từ Mobile App đến RESTful API và Cơ sở dữ liệu MySQL theo kiến trúc **Monorepo (`npm workspaces`)**, sử dụng **TypeScript** xuyên suốt.

---

## 1. Tổng quan dự án (Project Overview)

**Hotel Booking App** cho phép người dùng khám phá khách sạn theo điểm đến, tìm kiếm & lọc theo mức giá/đánh giá, xem chi tiết phòng, chọn lịch lưu trú trực quan, thanh toán qua cổng thanh toán Sandbox (VNPay / MoMo), quản lý đơn đặt phòng, đánh giá chất lượng lưu trú và nhận thông báo tức thì.

### Danh sách 14 chức năng đã hoàn thiện

#### Nhóm 1 — Chức năng cốt lõi (10 chức năng)
1. **Đăng ký tài khoản:** Tạo tài khoản mới với validate Zod, mã hóa mật khẩu bằng `bcryptjs` và tự động đăng nhập sau khi đăng ký.
2. **Đăng nhập & Duy trì phiên:** Xác thực bằng JWT, lưu trữ token an toàn trên thiết bị bằng `expo-secure-store` và tự động khôi phục phiên khi mở lại app.
3. **Khám phá trang chủ (Home):** Chào người dùng theo tên, banner khuyến mãi, danh sách cuộn ngang *Popular Destinations* và *Recommended Hotels* từ dữ liệu thật.
4. **Tìm kiếm theo thời gian thực:** Tìm khách sạn theo tên, thành phố hoặc địa chỉ có cơ chế debounce tối ưu lời gọi API.
5. **Lọc & Sắp xếp nâng cao:** Lọc theo điểm đánh giá (`All`, `5★`, `4★`, `3★`), lọc theo khoảng giá (`minPrice` – `maxPrice`), lọc theo thành phố và sắp xếp theo điểm đánh giá hoặc giá tăng/giảm dần.
6. **Xem chi tiết khách sạn & phòng:** Hiển thị ảnh bìa, địa chỉ, điểm đánh giá, 5 tiện ích nổi bật và 3 tab nội bộ (*Overview*, *Rooms*, *Reviews*).
7. **Đặt phòng kèm kiểm tra trùng lịch:** Chọn loại phòng, chọn ngày Check-in / Check-out bằng lịch trực quan (chặn ngày quá khứ và `checkOut <= checkIn`), chọn số khách theo sức chứa phòng; Backend dùng `prisma.$transaction` chống đặt trùng lịch (`409 Conflict`) và tự tính tổng tiền phía server.
8. **Xác nhận đặt phòng:** Màn hình xác nhận hiển thị mã đơn (`#HBxxxxxx`), khách sạn, ngày nhận/trả phòng, trạng thái thanh toán và tổng tiền.
9. **Quản lý & Hủy đơn đặt phòng:** Phân loại theo 4 tab trạng thái (*All*, *Upcoming*, *Completed*, *Cancelled*), hỗ trợ pull-to-refresh, tự động tải lại khi mở tab, xem chi tiết đơn và hủy đơn đang chờ/sắp tới trong Transaction.
10. **Xem & Chỉnh sửa hồ sơ cá nhân:** Tải thông tin tài khoản từ `GET /api/v1/users/me`, chỉnh sửa Họ tên & Số điện thoại qua `PATCH /api/v1/users/me` và đồng bộ tức thì vào Zustand + `expo-secure-store`.

#### Nhóm 2 — Chức năng nâng cao (4 chức năng)
11. **Thanh toán online qua cổng thanh toán (VNPay & MoMo Sandbox):** Tích hợp màn hình `PaymentGatewayScreen` vào luồng đặt phòng (`Booking` → `PaymentGateway` → `BookingConfirmed`), hỗ trợ sinh URL VNPay Sandbox ký chữ ký `HMAC-SHA512`, chế độ Sandbox Checkout kèm mã QR, đồng hồ đếm ngược 15 phút và cập nhật `Payment = paid` + `Booking = confirmed` trong Transaction.
12. **Đánh giá & Bình luận khách sạn:** Cho phép người dùng viết đánh giá 1–5 sao và nhận xét cho đơn `Completed` chưa đánh giá; Backend tự động kiểm tra quyền, chặn đánh giá trùng và tính lại điểm trung bình của khách sạn trong Transaction.
13. **Yêu thích khách sạn (Favorites / Wishlist):** Lưu/bỏ lưu khách sạn bằng nút trái tim đồng bộ tức thì (optimistic update) giữa *Home*, *Search*, *Hotel Detail* và màn hình *Favorites* riêng trong *Profile*.
14. **Thông báo đặt phòng (In-App & Local Notification):** Tự động ghi thông báo xuống MySQL khi đặt phòng thành công hoặc hủy phòng; hiển thị badge chấm đỏ trên nút chuông ở *Home*, màn hình danh sách thông báo kèm *Đánh dấu đã đọc tất cả*, và bắn thông báo cục bộ (`expo-notifications`) trên thanh trạng thái điện thoại.

---

## 2. Công nghệ sử dụng (Tech Stack)

| Nhóm | Công nghệ / Thư viện | Vai trò |
| :--- | :--- | :--- |
| **Monorepo** | `npm workspaces`, TypeScript 5.6 | Quản lý tập trung Mobile, Backend và gói Shared |
| **Mobile (`apps/mobile`)** | React Native, Expo SDK (`expo`), React Navigation (Native Stack & Bottom Tabs) | Xây dựng ứng dụng iOS/Android, điều hướng Stack & Tab |
| **Mobile State & Native** | Zustand, Axios, `expo-secure-store`, `expo-constants`, `expo-notifications`, `@expo/vector-icons` | Quản lý state, gọi REST API, lưu JWT bảo mật, tự nhận IP LAN, Local Notification |
| **Backend (`apps/backend`)** | Node.js, Express, TypeScript, `tsx`, Helmet, CORS, Morgan | Xây dựng RESTful API theo kiến trúc phân lớp (`Route → Middleware → Controller → Service → Prisma`) |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs`, Node `crypto` (HMAC-SHA512) | Xác thực người dùng, mã hóa mật khẩu, ký xác thực VNPay |
| **Shared (`packages/shared`)** | TypeScript DTOs, Zod | Dùng chung kiểu dữ liệu, constants và validation schemas giữa Mobile & Backend |
| **Database & ORM** | MySQL 8.0, Prisma ORM (`prisma`, `@prisma/client`) | Quản lý schema, migration, transaction và truy vấn kiểu an toàn |

---

## 3. Cấu trúc thư mục Monorepo (Project Structure)

```text
HotelBooking/
├── apps/
│   ├── backend/                        # REST API Server (Node.js + Express + Prisma)
│   │   ├── prisma/
│   │   │   ├── migrations/             # Lịch sử migration MySQL
│   │   │   ├── schema.prisma           # Định nghĩa toàn bộ 9 bảng & enums
│   │   │   └── seed.ts                 # Script tạo dữ liệu mẫu
│   │   ├── src/
│   │   │   ├── config/                 # env.ts, prisma.ts (Singleton PrismaClient)
│   │   │   ├── controllers/            # auth, user, hotel, destination, booking, payment, review, favorite, notification
│   │   │   ├── middlewares/            # auth.middleware.ts, validate.middleware.ts, error.middleware.ts
│   │   │   ├── routes/                 # Khai báo các cụm route /api/v1/*
│   │   │   ├── services/               # Xử lý nghiệp vụ & Prisma Transaction
│   │   │   ├── types/                  # Mở rộng kiểu Express Request (req.user)
│   │   │   ├── utils/                  # apiResponse.ts, jwt.ts, password.ts
│   │   │   ├── validators/             # Middleware validate body bằng Zod từ @hotel-booking/shared
│   │   │   ├── app.ts                  # Cấu hình Express app & global error handler
│   │   │   └── server.ts               # Điểm khởi chạy server & graceful shutdown
│   │   ├── .env.example
│   │   └── package.json
│   │
│   └── mobile/                         # Ứng dụng di động (React Native + Expo)
│       ├── src/
│       │   ├── components/             # Button, Input, Header, HotelCard, ScreenWrapper, Loading, ReviewModal, HealthStatusBanner
│       │   ├── constants/              # colors.ts, config.ts (tự động nhận IP LAN qua getBaseUrl)
│       │   ├── contexts/               # ThemeContext.tsx
│       │   ├── hooks/                  # useAuth.ts, useDebounce.ts, useHealthCheck.ts
│       │   ├── navigation/             # AppNavigator, AuthNavigator, MainTabNavigator, types.ts
│       │   ├── screens/                # 12 màn hình: Login, Register, Home, Search, HotelDetail, Booking, PaymentGateway, BookingConfirmed, MyBookings, Profile, Favorites, Notifications
│       │   ├── services/               # api.ts (Axios + JWT interceptor), auth, hotel, booking, payment, review, favorite, notification, health
│       │   ├── store/                  # Zustand stores: authStore, bookingStore, favoriteStore, notificationStore
│       │   ├── theme/                  # Design System Modern Minimal (theme.ts, index.ts)
│       │   ├── types/                  # Re-export models & navigation types
│       │   └── utils/                  # formatCurrency, formatDate, storage (SecureStore), notifications (expo-notifications)
│       ├── App.tsx
│       ├── index.ts                    # Entry point chuẩn cho Expo trong Monorepo
│       ├── metro.config.js             # Cấu hình Metro nhận diện packages/shared
│       ├── .env.example
│       └── package.json
│
├── packages/
│   └── shared/                         # Mã nguồn dùng chung (@hotel-booking/shared)
│       └── src/
│           ├── constants/              # roles.ts, bookingStatus.ts
│           ├── schemas/                # auth, booking, payment, review (Zod schemas)
│           ├── types/                  # api, user, hotel, room, booking, notification
│           └── index.ts
│
├── docs/                               # Tài liệu PRD, API, Database & Kiến trúc
├── .agent/                             # Quy tắc kiến trúc & cấu hình AI Agent
├── package.json                        # Root npm workspaces config
├── tsconfig.base.json                  # Cấu hình TypeScript nền cho toàn monorepo
└── README.md
```

---

## 4. Thiết kế Cơ sở dữ liệu (Database Schema)

Cơ sở dữ liệu **MySQL 8.0** được quản lý tập trung tại `apps/backend/prisma/schema.prisma`, gồm **9 bảng** và **2 enum**:

- **Enums:**
  - `BookingStatus`: `pending`, `confirmed`, `cancelled`, `completed`
  - `PaymentStatus`: `pending`, `paid`, `failed`, `refunded`

| Bảng (MySQL) | Model (Prisma) | Mô tả & Các trường chính | Quan hệ chính |
| :--- | :--- | :--- | :--- |
| `users` | `User` | Tài khoản người dùng (`id`, `full_name`, `email`, `password`, `phone`, `created_at`) | 1-N với `bookings`, `reviews`, `favorites`, `notifications` |
| `hotels` | `Hotel` | Thông tin khách sạn (`id`, `name`, `city`, `address`, `description`, `rating`, `thumbnail_url`) | 1-N với `rooms`, `reviews`, `favorites` |
| `rooms` | `Room` | Các loại phòng của khách sạn (`id`, `hotel_id`, `room_type`, `price`, `capacity`, `quantity`) | N-1 với `hotels`; 1-N với `room_images`, `bookings` |
| `room_images` | `RoomImage` | Hình ảnh chi tiết của từng loại phòng (`id`, `room_id`, `image_url`) | N-1 với `rooms` |
| `bookings` | `Booking` | Đơn đặt phòng (`id`, `user_id`, `room_id`, `check_in`, `check_out`, `guests_count`, `total_price`, `status`) | N-1 với `users`, `rooms`; 1-1 với `payments` |
| `payments` | `Payment` | Giao dịch thanh toán (`id`, `booking_id`, `amount`, `provider`, `payment_method`, `transaction_ref`, `status`, `paid_at`) | 1-1 với `bookings` |
| `reviews` | `Review` | Đánh giá khách sạn (`id`, `user_id`, `hotel_id`, `rating`, `comment`, `created_at`) | N-1 với `users`, `hotels` |
| `favorites` | `Favorite` | Danh sách khách sạn yêu thích (`id`, `user_id`, `hotel_id`, unique `[user_id, hotel_id]`) | N-1 với `users`, `hotels` |
| `notifications` | `Notification` | Thông báo trong ứng dụng (`id`, `user_id`, `title`, `message`, `type`, `is_read`, `created_at`) | N-1 với `users` |

---

## 5. Hướng dẫn cài đặt & Chạy dự án (Getting Started)

### Yêu cầu môi trường
- **Node.js** `>= 18.0.0` và **npm** `>= 9.0.0`
- **MySQL 8.0** đang chạy trên máy local (tạo sẵn database trống tên `hotel_booking`)
- Ứng dụng **Expo Go** trên điện thoại (iOS/Android) hoặc Android Emulator / iOS Simulator

### Bước 1: Cài đặt dependencies cho toàn bộ Monorepo
```bash
npm install
```

### Bước 2: Cấu hình biến môi trường (`.env`)
Tạo file `.env` riêng cho từng ứng dụng từ file `.env.example` (tuyệt đối không commit file `.env` lên Git):

```bash
# Backend
cp apps/backend/.env.example apps/backend/.env

# Mobile
cp apps/mobile/.env.example apps/mobile/.env
```

Chỉnh sửa `apps/backend/.env` với thông tin MySQL của bạn:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL="mysql://<DB_USER>:<DB_PASSWORD>@127.0.0.1:3306/hotel_booking"
JWT_SECRET="your_jwt_secret_key"
JWT_EXPIRES_IN="7d"
CORS_ORIGIN="*"

# Tùy chọn: VNPay Sandbox (để trống nếu dùng chế độ Sandbox Checkout tích hợp sẵn)
VNPAY_TMN_CODE=""
VNPAY_HASH_SECRET=""
VNPAY_URL="https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"
VNPAY_RETURN_URL="http://localhost:3000/api/v1/payments/vnpay-return"
```

> **Lưu ý về mạng cho Mobile:** `apps/mobile/src/constants/config.ts` có hàm `getBaseUrl()` tự động lấy địa chỉ IP LAN của máy tính từ `Constants.expoConfig?.hostUri` (trỏ vào port `3000`), nên khi chạy trên Expo Go cùng mạng Wi-Fi bạn không cần sửa IP cứng thủ công.

### Bước 3: Đồng bộ Database, sinh Prisma Client & Seed dữ liệu mẫu
```bash
cd apps/backend
npx prisma db push
npx prisma generate
npx prisma db seed
cd ../..
```

### Bước 4: Build gói dùng chung (`packages/shared`)
```bash
npm run build:shared
```

### Bước 5: Khởi chạy Backend & Mobile (mở 2 terminal song song)
- **Terminal 1 — Chạy Backend API (port `3000`):**
  ```bash
  npm run dev:backend
  ```
- **Terminal 2 — Chạy Mobile App (Expo):**
  ```bash
  npm run dev:mobile
  ```
  Quét mã QR bằng **Expo Go** (hoặc nhấn `a` cho Android Emulator / `i` cho iOS Simulator).

### Tài khoản test mẫu (từ `prisma/seed.ts`)

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| **Khách hàng (Customer)** | `customer@example.com` | `123456` |
| **Quản trị (Admin)** | `admin@example.com` | `123456` |

> **Thông tin thẻ test Sandbox VNPay (khi test màn hình thanh toán):** Ngân hàng `NCB`, Số thẻ `9704198526191432198`, Tên chủ thẻ `NGUYEN VAN A`, Ngày phát hành `07/15`, OTP `123456` — hoặc bấm trực tiếp nút **"Confirm Payment (Simulate Success)"** trên màn hình `PaymentGatewayScreen`.

---

## 6. Danh sách REST API Endpoints chính

Base URL: `http://localhost:3000/api/v1` — Mọi response tuân theo định dạng chuẩn `{ success, message, data | errors }`.

### System
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/health` | Không | Kiểm tra trạng thái API và kết nối MySQL qua Prisma |

### Auth & Users
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/register` | Không | Đăng ký tài khoản mới và trả về JWT |
| `POST` | `/api/v1/auth/login` | Không | Đăng nhập bằng email & mật khẩu, trả về JWT |
| `GET` | `/api/v1/users/me` | JWT | Lấy thông tin hồ sơ người dùng đang đăng nhập |
| `PATCH` | `/api/v1/users/me` | JWT | Cập nhật họ tên (`fullName`) và số điện thoại (`phone`) |

### Hotels & Destinations
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/hotels` | Không | Tìm kiếm, lọc (`city`, `keyword`, `minRating`, `minPrice`, `maxPrice`, `sortBy`) và phân trang khách sạn |
| `GET` | `/api/v1/hotels/:id` | Không | Lấy chi tiết khách sạn kèm `images`, `amenities`, `rooms` và `reviews` |
| `GET` | `/api/v1/destinations` | Không | Lấy danh sách điểm đến nổi bật kèm ảnh đại diện và số lượng khách sạn |

### Bookings
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/bookings` | JWT | Tạo đơn đặt phòng (`pending`) + kiểm tra trùng lịch bằng Prisma Transaction |
| `GET` | `/api/v1/bookings/me` | JWT | Lấy danh sách đơn đặt phòng của user (hỗ trợ lọc `status`, kèm cờ `hasReview`) |
| `PATCH` | `/api/v1/bookings/:id/cancel` | JWT | Hủy đơn đặt phòng hợp lệ (`pending` / `confirmed`) trong Transaction |

### Payments
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/payments/create-url` | JWT | Khởi tạo giao dịch thanh toán VNPay Sandbox (`HMAC-SHA512`) / MoMo Sandbox Checkout |
| `POST` | `/api/v1/payments/confirm` | JWT | Xác nhận hoặc hủy giao dịch thanh toán, cập nhật `Payment` + `Booking` và tạo thông báo |
| `GET` | `/api/v1/payments/vnpay-return` | Không | Callback xác thực chữ ký trả về từ cổng VNPay Sandbox |

### Reviews
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/reviews` | JWT | Gửi đánh giá 1–5 sao & bình luận, tự động tính lại điểm trung bình khách sạn |

### Favorites
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/favorites` | JWT | Lấy danh sách khách sạn yêu thích của người dùng |
| `POST` | `/api/v1/favorites/:hotelId/toggle` | JWT | Thêm hoặc xóa khách sạn khỏi danh sách yêu thích (`{ isFavorite }`) |

### Notifications
| Method | Endpoint | Auth | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/notifications` | JWT | Lấy danh sách thông báo của người dùng kèm số lượng chưa đọc (`unreadCount`) |
| `PATCH` | `/api/v1/notifications/read-all` | JWT | Đánh dấu toàn bộ thông báo của người dùng là đã đọc |
