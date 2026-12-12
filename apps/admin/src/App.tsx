import React, { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { useAuthStore } from './store/authStore';

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isHydrated } = useAuthStore();

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FC] text-sm text-[#5B677D]">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <RequireAdmin>
            <AppShell />
          </RequireAdmin>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="bookings"
          element={
            <PlaceholderPage
              title="Bookings"
              description="Quản lý danh sách và cập nhật trạng thái đơn đặt phòng"
            />
          }
        />
        <Route
          path="hotels"
          element={
            <PlaceholderPage
              title="Hotels & Rooms"
              description="Quản lý danh sách khách sạn và các loại phòng"
            />
          }
        />
        <Route
          path="users"
          element={
            <PlaceholderPage
              title="Users"
              description="Quản lý tài khoản khách hàng và phân quyền"
            />
          }
        />
        <Route
          path="reviews"
          element={
            <PlaceholderPage
              title="Reviews"
              description="Kiểm duyệt và quản lý đánh giá của khách hàng"
            />
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
