import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarCheck2,
  Hotel,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { AdminDashboardResponse, BOOKING_STATUS } from '@hotel-booking/shared';
import { adminService } from '../services/admin.service';
import { formatCompactVnd, formatCurrency, formatDate } from '../utils/format';

function getStatusStyle(status: string) {
  if (status === BOOKING_STATUS.CONFIRMED) {
    return { label: 'Đã xác nhận', cls: 'bg-[#E8F7EF] text-[#16A36A]' };
  }
  if (status === BOOKING_STATUS.COMPLETED) {
    return { label: 'Hoàn thành', cls: 'bg-[#E8EEFF] text-[#123D7A]' };
  }
  if (status === BOOKING_STATUS.CANCELLED) {
    return { label: 'Đã hủy', cls: 'bg-[#FDECEC] text-[#E54848]' };
  }
  return { label: 'Chờ thanh toán', cls: 'bg-amber-50 text-amber-700' };
}

export function DashboardPage() {
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu thống kê.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const summary = data?.summary;
  const statCards = [
    {
      label: 'Tổng doanh thu',
      value: summary ? formatCurrency(summary.totalRevenue) : '0 ₫',
      sub: 'Từ các giao dịch đã thanh toán',
      icon: Wallet,
    },
    {
      label: 'Tổng đơn đặt phòng',
      value: summary ? summary.totalBookings.toLocaleString('vi-VN') : '0',
      sub: 'Toàn hệ thống',
      icon: CalendarCheck2,
    },
    {
      label: 'Tổng khách sạn',
      value: summary ? summary.totalHotels.toLocaleString('vi-VN') : '0',
      sub: 'Đang hoạt động',
      icon: Hotel,
    },
    {
      label: 'Tổng khách hàng',
      value: summary ? summary.totalCustomers.toLocaleString('vi-VN') : '0',
      sub: 'Tài khoản người dùng',
      icon: Users,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Dashboard</h1>
          <p className="mt-1 text-sm text-[#5B677D]">
            Tổng quan doanh thu, lượng đặt phòng và các giao dịch mới nhất
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#172033] transition-colors hover:bg-[#F5F7FC] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 text-[#123D7A] ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E54848]">
          {error}
        </div>
      ) : null}

      {/* Row 1: 4 Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map(({ label, value, sub, icon: Icon }) => (
          <div
            key={label}
            className="rounded-2xl border border-[#E4E9F2] bg-white p-5 shadow-subtle"
          >
            <div className="flex items-start justify-between">
              <p className="text-sm font-medium text-[#5B677D]">{label}</p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#123D7A]">
                <Icon className="h-[18px] w-[18px]" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold tracking-tight text-[#172033]">
              {loading && !data ? '—' : value}
            </p>
            <p className="mt-1 text-xs text-[#8994A8]">{sub}</p>
          </div>
        ))}
      </div>

      {/* Row 2: Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E4E9F2] bg-white p-6 shadow-subtle lg:col-span-7">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#172033]">Doanh thu 6 tháng gần nhất</h2>
            <p className="mt-0.5 text-xs text-[#5B677D]">
              Tổng doanh thu thanh toán thành công (VND)
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data?.monthlyStats ?? []}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E9F2" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5B677D', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactVnd(v)}
                  tick={{ fill: '#5B677D', fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), 'Doanh thu']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E4E9F2',
                    boxShadow: '0 4px 16px rgba(23,32,51,0.06)',
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="revenue" fill="#123D7A" radius={[8, 8, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4E9F2] bg-white p-6 shadow-subtle lg:col-span-5">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-[#172033]">Lượng đặt phòng theo tháng</h2>
            <p className="mt-0.5 text-xs text-[#5B677D]">Số đơn đặt phòng được tạo trong 6 tháng</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data?.monthlyStats ?? []}
                margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E4E9F2" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5B677D', fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5B677D', fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value: number) => [`${value} đơn`, 'Đặt phòng']}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E4E9F2',
                    boxShadow: '0 4px 16px rgba(23,32,51,0.06)',
                    fontSize: 13,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="bookings"
                  stroke="#3975C6"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#123D7A', strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: '#123D7A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Bookings Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-subtle">
        <div className="flex items-center justify-between border-b border-[#E4E9F2] px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#172033]">Đơn đặt phòng gần đây</h2>
            <p className="mt-0.5 text-xs text-[#5B677D]">5 đơn đặt phòng mới nhất trong hệ thống</p>
          </div>
          <Link
            to="/bookings"
            className="text-sm font-semibold text-[#3975C6] hover:underline"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E9F2] bg-[#F5F7FC] text-xs font-semibold text-[#5B677D]">
                <th className="px-6 py-3">Mã đơn</th>
                <th className="px-6 py-3">Khách hàng</th>
                <th className="px-6 py-3">Khách sạn & Phòng</th>
                <th className="px-6 py-3">Ngày lưu trú</th>
                <th className="px-6 py-3 text-right">Tổng tiền</th>
                <th className="px-6 py-3 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F2] text-sm">
              {data?.recentBookings && data.recentBookings.length > 0 ? (
                data.recentBookings.map((booking) => {
                  const statusMeta = getStatusStyle(booking.status);
                  return (
                    <tr key={booking.id} className="transition-colors hover:bg-[#F5F7FC]/60">
                      <td className="px-6 py-4 font-semibold text-[#123D7A]">
                        {booking.bookingCode}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-[#172033]">{booking.customerName}</p>
                        <p className="text-xs text-[#5B677D]">{booking.customerEmail}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-medium text-[#172033]">{booking.hotelName}</p>
                        <p className="text-xs text-[#5B677D]">{booking.roomType}</p>
                      </td>
                      <td className="px-6 py-4 text-xs text-[#5B677D]">
                        {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-[#172033]">
                        {formatCurrency(booking.totalPrice)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusMeta.cls}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#8994A8]">
                    {loading ? 'Đang tải danh sách đơn đặt phòng...' : 'Chưa có đơn đặt phòng nào.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
