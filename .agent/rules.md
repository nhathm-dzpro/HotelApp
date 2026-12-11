# PROJECT RULES - HOTEL BOOKING MONOREPO

## 1. Core Architectural Conventions (BẮT BUỘC TUÂN THỦ)
- **Workspace Isolation:** `apps/mobile` và `apps/backend` có `package.json` và dependencies riêng biệt.
- **Database Boundary:** Mobile TUYỆT ĐỐI KHÔNG truy cập trực tiếp MySQL; mọi dữ liệu phải đi qua REST API của `apps/backend`.
- **Backend-Owned Business Logic:** Toàn bộ nghiệp vụ đặt phòng (tính tổng tiền, kiểm tra phòng trống theo ngày check-in/check-out, chống trùng lịch, cập nhật trạng thái đơn) do `apps/backend` chịu trách nhiệm xử lý.
- **Thin UI Components:** Không đặt business logic trong các UI components (`apps/mobile/src/components/`). Components chỉ nhận props và hiển thị; logic gọi API, biến đổi dữ liệu đặt tại `services/`, `hooks/` hoặc `store/`.
- **Minimal Shared Package:** `packages/shared` chỉ chứa những thứ thực sự dùng chung giữa Mobile và Backend (TypeScript DTO types, Zod validation schemas, enums/constants). Không đưa code đặc thù của React Native hay Express/Prisma vào `shared`.
- **Environment Isolation:** Sử dụng file `.env` riêng cho từng ứng dụng (`apps/backend/.env` và `apps/mobile/.env`). Tuyệt đối không commit secrets hoặc file `.env` lên Git.
- **Database Migrations:** Toàn bộ schema và migrations của MySQL được quản lý tập trung bằng **Prisma** (`apps/backend/prisma/schema.prisma`).

## 2. Skill Usage Rules
- Khi chỉnh sửa hoặc tạo mới giao diện, component, hoặc màn hình trong `apps/mobile`: BẮT BUỘC đọc và áp dụng skill `frontend-design` tại `.agent/skills/frontend-design/SKILL.md`.
- Khi viết hoặc sửa API, controller, service, middleware, hoặc truy vấn Prisma trong `apps/backend`: BẮT BUỘC đọc và áp dụng skill `nodejs-backend-patterns` tại `.agent/skills/nodejs-backend-patterns/SKILL.md` (kèm `resources/implementation-playbook.md` khi cần mẫu triển khai).

## 3. Backend & Prisma Rules
- Luồng xử lý chuẩn: `Route -> Middleware (Auth/Validate) -> Controller -> Service -> Prisma Client`. Không gọi `prisma` trực tiếp trong Controller.
- Các thao tác tạo hoặc hủy đơn đặt phòng (`Booking`) bắt buộc dùng `prisma.$transaction(...)` để đảm bảo toàn vẹn dữ liệu và chống đặt trùng phòng.
- Mọi API response trả về đúng định dạng chuẩn trong `apps/backend/src/utils/apiResponse.ts`.

## 4. Mobile UI/UX Rules
- Giao diện phẳng, tối giản, sạch sẽ, không thêm icon trang trí dư thừa.
- Bọc màn hình trong `SafeAreaView` (`react-native-safe-area-context`) và dùng `KeyboardAvoidingView` cho các màn hình nhập liệu.
- Sử dụng màu sắc tập trung tại `apps/mobile/src/constants/colors.ts`.
