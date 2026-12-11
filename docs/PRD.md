# Product Requirements Document (PRD) — Hotel Booking App

## 1. Mục tiêu sản phẩm
Xây dựng ứng dụng di động đặt phòng khách sạn giúp người dùng tìm kiếm, xem chi tiết, đặt phòng và quản lý lịch sử đặt phòng nhanh chóng, trực quan.

## 2. Đối tượng người dùng
- **Khách hàng (`customer`)**: Tìm kiếm khách sạn, xem danh sách phòng, đặt phòng, hủy đặt phòng và quản lý tài khoản.
- **Quản trị viên (`admin`)**: Quản lý dữ liệu khách sạn, phòng và đơn đặt phòng (mở rộng ở giai đoạn tiếp theo).

## 3. Tính năng cốt lõi (MVP)
1. **Xác thực người dùng**: Đăng ký, Đăng nhập (JWT), duy trì phiên đăng nhập với AsyncStorage.
2. **Khám phá & Tìm kiếm khách sạn**: Xem danh sách khách sạn nổi bật, tìm kiếm theo tên/thành phố/địa chỉ có debounce.
3. **Chi tiết khách sạn & phòng**: Xem thông tin mô tả, đánh giá, tiện ích và danh sách các loại phòng.
4. **Đặt phòng**: Chọn ngày nhận/trả phòng, số khách, ghi chú đặc biệt và tự động tính tổng tiền.
5. **Quản lý đặt phòng**: Xem danh sách đơn đặt phòng đã tạo, trạng thái đơn và hỗ trợ hủy đơn.
6. **Hồ sơ cá nhân**: Xem thông tin tài khoản và đăng xuất.
