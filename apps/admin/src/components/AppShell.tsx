import React, { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Building2,
  CalendarCheck2,
  CheckCheck,
  Hotel,
  Landmark,
  LayoutDashboard,
  LogOut,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import { AppNotification } from '@hotel-booking/shared';
import { useAuthStore } from '../store/authStore';
import { notificationService } from '../services/notification.service';
import { adminService } from '../services/admin.service';
import { formatDate, getInitials } from '../utils/format';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/bookings', label: 'Bookings', icon: CalendarCheck2, showPendingBadge: true },
  { to: '/hotels', label: 'Hotels & Rooms', icon: Hotel },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/reviews', label: 'Reviews', icon: Star },
  { to: '/payment-settings', label: 'Cài đặt thanh toán', icon: Landmark },
];

export interface AdminShellOutletContext {
  searchQuery: string;
  pendingPaymentsCount: number;
  refreshPendingPayments: () => Promise<void>;
}

export function AppShell() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState(0);
  const [pendingToast, setPendingToast] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const prevPendingCountRef = useRef<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // Ignore silent header poll errors
    }
  }, []);

  const refreshPendingPayments = useCallback(async () => {
    try {
      const data = await adminService.getPendingPayments();
      const nextCount = data.count;
      setPendingPaymentsCount(nextCount);

      if (prevPendingCountRef.current !== null && nextCount > prevPendingCountRef.current) {
        setPendingToast('Có đơn đặt phòng mới đã thanh toán đang chờ duyệt phòng!');
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => {
          setPendingToast(null);
        }, 7000);
      }
      prevPendingCountRef.current = nextCount;
    } catch {
      // Ignore silent polling errors
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    void refreshPendingPayments();

    const pollInterval = setInterval(() => {
      void refreshPendingPayments();
    }, 5000);

    return () => {
      clearInterval(pollInterval);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [loadNotifications, refreshPendingPayments]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignore error
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F7FC] text-[#172033]">
      {/* Fixed Left Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-[#E4E9F2] bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-[#E4E9F2] px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#123D7A] text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-tight text-[#172033]">Hotel Admin</p>
            <p className="text-xs text-[#5B677D]">Management Portal</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ to, label, icon: Icon, showPendingBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#E8EEFF] font-semibold text-[#123D7A]'
                    : 'text-[#5B677D] hover:bg-[#F5F7FC] hover:text-[#172033]'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px]" />
                <span>{label}</span>
              </span>
              {showPendingBadge && pendingPaymentsCount > 0 ? (
                <span className="inline-flex min-w-[22px] items-center justify-center rounded-full bg-[#E54848] px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {pendingPaymentsCount}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#E4E9F2] p-3">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#E54848] transition-colors hover:bg-red-50"
          >
            <LogOut className="h-[18px] w-[18px]" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E4E9F2] bg-white px-6 lg:px-8">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8994A8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh mã đơn, khách sạn, khách hàng..."
              className="h-10 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] pl-10 pr-4 text-sm text-[#172033] placeholder-[#8994A8] outline-none transition-colors focus:border-[#123D7A] focus:bg-white"
            />
          </div>

          <div className="ml-4 flex items-center gap-4">
            {/* Notification Bell Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen) void loadNotifications();
                }}
                aria-label="Thông báo"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4E9F2] bg-white text-[#5B677D] transition-colors hover:bg-[#F5F7FC] hover:text-[#172033]"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 ? (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#E54848]" />
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 z-30 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-card">
                  <div className="flex items-center justify-between border-b border-[#E4E9F2] px-4 py-3">
                    <span className="text-sm font-semibold text-[#172033]">
                      Thông báo ({unreadCount})
                    </span>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => void handleMarkAllRead()}
                        className="flex items-center gap-1 text-xs font-medium text-[#3975C6] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Đánh dấu đã đọc
                      </button>
                    ) : null}
                  </div>

                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E4E9F2]">
                    {notifications.length > 0 ? (
                      notifications.slice(0, 8).map((item) => (
                        <div
                          key={item.id}
                          className={`px-4 py-3 ${!item.isRead ? 'bg-[#F5F7FC]' : 'bg-white'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-[#172033]">{item.title}</p>
                            {!item.isRead ? (
                              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#123D7A]" />
                            ) : null}
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#5B677D]">
                            {item.message}
                          </p>
                          <p className="mt-1 text-[11px] text-[#8994A8]">
                            {formatDate(item.createdAt)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-8 text-center text-xs text-[#8994A8]">
                        Chưa có thông báo mới.
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Admin Profile */}
            <div className="flex items-center gap-3 border-l border-[#E4E9F2] pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8EEFF] text-xs font-bold text-[#123D7A]">
                {getInitials(user?.fullName)}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold leading-tight text-[#172033]">
                  {user?.fullName || 'Hotel Admin'}
                </p>
                <p className="text-xs text-[#5B677D]">{user?.email || 'admin@example.com'}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet
            context={
              {
                searchQuery,
                pendingPaymentsCount,
                refreshPendingPayments,
              } satisfies AdminShellOutletContext
            }
          />
        </main>
      </div>

      {/* Live Toast Notification for New Pending Payments */}
      {pendingToast ? (
        <div className="fixed bottom-6 right-6 z-50 flex max-w-sm items-start gap-3 rounded-2xl border border-[#123D7A]/20 bg-white p-4 shadow-card">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#123D7A]">
            <Bell className="h-4 w-4" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-bold text-[#172033]">Đơn mới chờ duyệt phòng</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#5B677D]">{pendingToast}</p>
            <button
              type="button"
              onClick={() => {
                setPendingToast(null);
                navigate('/bookings');
              }}
              className="mt-2 text-xs font-semibold text-[#123D7A] hover:underline"
            >
              Xem đơn đặt phòng →
            </button>
          </div>
          <button
            type="button"
            onClick={() => setPendingToast(null)}
            className="text-[#8994A8] hover:text-[#172033]"
            aria-label="Đóng thông báo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
