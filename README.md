# Hotel Booking App (Monorepo)

Ứng dụng đặt phòng khách sạn đa nền tảng (Đồ án cuối kỳ môn Phát triển Ứng dụng Đa nền tảng), xây dựng theo kiến trúc **Monorepo** sử dụng TypeScript xuyên suốt.

---

## 1. Tech Stack (Công nghệ sử dụng)

| Hạng mục | Lựa chọn |
| :--- | :--- |
| **Repository** | Monorepo |
| **Package Manager** | npm Workspaces |
| **Mobile** | React Native + Expo |
| **Language** | TypeScript |
| **Navigation** | React Navigation (Native Stack & Bottom Tabs) |
| **State & Storage (Mobile)** | Zustand + `expo-secure-store` |
| **Backend** | Node.js + Express |
| **ORM** | Prisma |
| **Database** | MySQL 8.0 |
| **Validation** | Zod |
| **Authentication** | JWT + bcryptjs |
| **Version Control** | Git + GitHub |

---

## 2. Quy ước kiến trúc & Ràng buộc phát triển (Dành cho AI Agent & Dev)

Mọi thay đổi mã nguồn trong dự án **BẮT BUỘC** tuân thủ các nguyên tắc sau:

1. **Tách biệt Workspace:** `apps/mobile` và `apps/backend` có file `package.json` và dependencies riêng biệt.
2. **Ranh giới Database:** Mobile **tuyệt đối không** truy cập trực tiếp MySQL; mọi dữ liệu phải giao tiếp thông qua REST API của `apps/backend`.
3. **Nghiệp vụ tập trung ở Backend:** Toàn bộ logic nghiệp vụ đặt phòng (kiểm tra phòng trống theo khoảng ngày check-in/check-out, chống trùng lịch bằng Prisma Transaction, tính tổng tiền, cập nhật trạng thái đơn) do `apps/backend` chịu trách nhiệm xử lý.
4. **UI Components thuần hiển thị:** Không đặt business logic trong các UI components (`apps/mobile/src/components/`). Components chỉ nhận props và render giao diện; logic gọi API và xử lý dữ liệu đặt ở `services/`, `hooks/`, hoặc `store/`.
5. **Shared tối giản:** `packages/shared` chỉ chứa các thành phần thực sự dùng chung giữa Mobile và Backend (TypeScript DTO types, Zod validation schemas, enums/constants). Không đưa code đặc thù của React Native hay Express/Prisma vào `shared`.
6. **Cô lập biến môi trường:** Sử dụng file `.env` riêng cho từng ứng dụng (`apps/backend/.env` và `apps/mobile/.env`). Tuyệt đối không commit secrets hoặc file `.env` lên Git.
7. **Quản lý Database Migrations:** Toàn bộ schema và lịch sử thay đổi bảng trong MySQL được quản lý tập trung bằng **Prisma** (`apps/backend/prisma/schema.prisma`).
8. **Agent Skills:**
   - Khi làm việc với giao diện trong `apps/mobile`: áp dụng skill `frontend-design` (`.agent/skills/frontend-design/SKILL.md`).
   - Khi làm việc với API/Database trong `apps/backend`: áp dụng skill `nodejs-backend-patterns` (`.agent/skills/nodejs-backend-patterns/SKILL.md`).

---

## 3. Cấu trúc thư mục

```text
HotelBooking/
├── apps/
│   ├── mobile/                 # Ứng dụng di động React Native + Expo (8 màn hình chính)
│   └── backend/                # REST API Server Node.js + Express + Prisma
├── packages/
│   └── shared/                 # Types, Zod schemas & Constants dùng chung
├── docs/                       # Tài liệu PRD, API, Database & Kiến trúc
├── .agent/                     # Rules và Skills cho AI Coding Agent
├── .gitignore
├── package.json                # Root workspace config
├── README.md
└── tsconfig.base.json
```
