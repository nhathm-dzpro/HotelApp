# Hotel Booking App (Monorepo)

Ứng dụng Đặt phòng Khách sạn xây dựng theo kiến trúc **Monorepo (npm workspaces)** sử dụng **TypeScript** xuyên suốt.

## Kiến trúc hệ thống
- **`apps/mobile`**: React Native + Expo (Managed Workflow, TypeScript, Zustand, React Navigation)
- **`apps/backend`**: Node.js + Express + TypeScript + MySQL (`mysql2/promise`) + Zod + JWT
- **`packages/shared`**: Types, Zod validation schemas và Constants dùng chung giữa Mobile & Backend
- **`database/`**: MySQL 8.0 DDL schema, migrations và seed data
- **`docs/`**: Tài liệu PRD, Database, API và Cấu trúc dự án

## Cài đặt & Khởi chạy

1. **Cài đặt dependencies cho toàn bộ workspace:**
   ```bash
   npm install
   ```

2. **Cấu hình biến môi trường:**
   ```bash
   cp .env.example apps/backend/.env
   ```
   Cập nhật thông tin kết nối MySQL trong `apps/backend/.env`.

3. **Khởi tạo cơ sở dữ liệu MySQL 8.0:**
   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p hotel_booking < database/seeds/001_seed_data.sql
   ```

4. **Build package dùng chung:**
   ```bash
   npm run build:shared
   ```

5. **Chạy Backend:**
   ```bash
   npm run dev:backend
   ```

6. **Chạy Mobile (Expo):**
   ```bash
   npm run dev:mobile
   ```

## Tài liệu tham khảo
- [PRD.md](docs/PRD.md)
- [DATABASE.md](docs/DATABASE.md)
- [API.md](docs/API.md)
- [PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md)
