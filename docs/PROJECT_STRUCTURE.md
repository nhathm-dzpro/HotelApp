# Project Structure — Hotel Booking Monorepo

Dự án sử dụng **npm workspaces** gồm 3 package chính:

1. **`packages/shared` (`@hotel-booking/shared`)**
   - Chứa TypeScript interfaces (`User`, `Hotel`, `Room`, `Booking`, `ApiResponse`), constants (`USER_ROLES`, `BOOKING_STATUS`) và Zod validation schemas (`registerSchema`, `loginSchema`, `createBookingSchema`).
2. **`apps/backend` (`@hotel-booking/backend`)**
   - RESTful API xây dựng với Express, TypeScript, `mysql2/promise`, JWT và Zod middleware.
3. **`apps/mobile` (`@hotel-booking/mobile`)**
   - Ứng dụng React Native + Expo (Managed Workflow), quản lý state với Zustand, điều hướng với React Navigation và cấu hình `metro.config.js` để import trực tiếp từ `@hotel-booking/shared`.
4. **`database/`**
   - Lưu trữ DDL schema, migrations và seed data cho MySQL 8.0.
5. **`docs/`**
   - Tài liệu kỹ thuật và yêu cầu sản phẩm.
