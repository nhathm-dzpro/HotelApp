import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { CheckCircle2, ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react';
import { AdminBookingItem, BOOKING_STATUS, BookingStatus } from '@hotel-booking/shared';
import { adminService, getApiErrorMessage } from '../services/admin.service';
import { AdminShellOutletContext } from '../components/AppShell';
import { Modal } from '../components/Modal';
import { formatCurrency, formatDate } from '../utils/format';

const STATUS_OPTIONS: { value: '' | BookingStatus; label: string }[] = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: BOOKING_STATUS.PENDING, label: 'Chờ xác nhận' },
  { value: BOOKING_STATUS.CONFIRMED, label: 'Đã xác nhận' },
  { value: BOOKING_STATUS.COMPLETED, label: 'Hoàn thành' },
  { value: BOOKING_STATUS.CANCELLED, label: 'Đã hủy' },
];

function getBookingBadge(status: BookingStatus) {
  switch (status) {
    case BOOKING_STATUS.CONFIRMED:
      return { label: 'Đã xác nhận', cls: 'bg-[#E8F7EF] text-[#16A36A]' };
    case BOOKING_STATUS.COMPLETED:
      return { label: 'Hoàn thành', cls: 'bg-[#E8EEFF] text-[#123D7A]' };
    case BOOKING_STATUS.CANCELLED:
      return { label: 'Đã hủy', cls: 'bg-[#FDECEC] text-[#E54848]' };
    default:
      return { label: 'Chờ duyệt', cls: 'bg-amber-50 text-amber-700' };
  }
}

function getPaymentBadge(status?: string | null, provider?: string | null) {
  const providerSuffix = provider ? ` · ${provider}` : '';
  const normalized = status?.toUpperCase();
  if (normalized === 'SUCCEEDED' || normalized === 'PAID') {
    return { label: `Đã thanh toán${providerSuffix}`, cls: 'bg-[#E8F7EF] text-[#16A36A]' };
  }
  if (normalized === 'CANCELLED') {
    return { label: 'Đã hủy thanh toán', cls: 'bg-[#F5F7FC] text-[#5B677D]' };
  }
  if (normalized === 'FAILED') {
    return { label: 'Thanh toán thất bại', cls: 'bg-[#FDECEC] text-[#E54848]' };
  }
  return { label: `Chờ thanh toán${providerSuffix}`, cls: 'bg-amber-50 text-amber-700' };
}

export function BookingsPage() {
  const outletCtx = useOutletContext<AdminShellOutletContext | undefined>();
  const [bookings, setBookings] = useState<AdminBookingItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [statusFilter, setStatusFilter] = useState<'' | BookingStatus>('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Status update modal
  const [editingBooking, setEditingBooking] = useState<AdminBookingItem | null>(null);
  const [nextStatus, setNextStatus] = useState<BookingStatus>(BOOKING_STATUS.CONFIRMED);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Confirm VietQR payment modal
  const [confirmingBooking, setConfirmingBooking] = useState<AdminBookingItem | null>(null);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getBookings({
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
        page,
        limit: 10,
      });
      setBookings(res.items);
      setTotal(res.pagination.total);
      setTotalPages(Math.max(1, res.pagination.totalPages));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách đơn đặt phòng.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch, page]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const openStatusModal = (booking: AdminBookingItem) => {
    setEditingBooking(booking);
    setNextStatus(booking.status);
    setModalError(null);
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    setSaving(true);
    setModalError(null);
    try {
      const updated = await adminService.updateBookingStatus(editingBooking.id, {
        status: nextStatus,
      });
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setEditingBooking(null);
      void outletCtx?.refreshPendingPayments();
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Không thể cập nhật trạng thái đơn.'));
    } finally {
      setSaving(false);
    }
  };

  const handleApproveBooking = async () => {
    if (!confirmingBooking) return;
    setConfirmingPayment(true);
    setConfirmError(null);
    try {
      const updated = await adminService.approveBooking(confirmingBooking.id);
      setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setConfirmingBooking(null);
      void outletCtx?.refreshPendingPayments();
    } catch (err) {
      setConfirmError(getApiErrorMessage(err, 'Không thể duyệt đơn đặt phòng này.'));
    } finally {
      setConfirmingPayment(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Bookings</h1>
          <p className="mt-1 text-sm text-[#5B677D]">
            Quản lý toàn bộ đơn đặt phòng ({total} đơn) và thông báo tự động cho khách hàng
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBookings()}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#172033] transition-colors hover:bg-[#F5F7FC] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 text-[#123D7A] ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E9F2] bg-white p-4 shadow-subtle sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8994A8]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo mã đơn (#HB...), tên khách hàng, email hoặc khách sạn..."
            className="h-10 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] pl-10 pr-4 text-sm text-[#172033] placeholder-[#8994A8] outline-none focus:border-[#123D7A] focus:bg-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as '' | BookingStatus);
            setPage(1);
          }}
          className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm font-medium text-[#172033] outline-none focus:border-[#123D7A]"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value || 'all'} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E54848]">
          {error}
        </div>
      ) : null}

      {/* Data Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E9F2] bg-[#F5F7FC] text-xs font-semibold text-[#5B677D]">
                <th className="px-5 py-3.5">Mã đơn</th>
                <th className="px-5 py-3.5">Khách hàng</th>
                <th className="px-5 py-3.5">Khách sạn & Phòng</th>
                <th className="px-5 py-3.5">Nhận / Trả phòng</th>
                <th className="px-5 py-3.5 text-right">Tổng tiền</th>
                <th className="px-5 py-3.5">Trạng thái thanh toán</th>
                <th className="px-5 py-3.5">Trạng thái đặt phòng</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F2] text-sm">
              {bookings.length > 0 ? (
                bookings.map((b) => {
                  const statusBadge = getBookingBadge(b.status);
                  const payBadge = getPaymentBadge(b.paymentStatus, b.paymentProvider);

                  return (
                    <tr key={b.id} className="transition-colors hover:bg-[#F5F7FC]/60">
                      <td className="px-5 py-4 font-semibold text-[#123D7A]">{b.bookingCode}</td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#172033]">{b.customerName}</p>
                        <p className="text-xs text-[#5B677D]">{b.customerEmail}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#172033]">{b.hotelName}</p>
                        <p className="text-xs text-[#5B677D]">
                          {b.roomType} · {b.guestsCount} khách
                        </p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#5B677D]">
                        <p>{formatDate(b.checkIn)}</p>
                        <p>→ {formatDate(b.checkOut)}</p>
                      </td>
                      <td className="px-5 py-4 text-right font-semibold text-[#172033]">
                        {formatCurrency(b.totalPrice)}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${payBadge.cls}`}
                        >
                          {payBadge.label}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusBadge.cls}`}
                        >
                          {statusBadge.label}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          {b.status === BOOKING_STATUS.PENDING ? (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmingBooking(b);
                                setConfirmError(null);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D7A] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Duyệt đặt phòng
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openStatusModal(b)}
                            className="rounded-lg bg-[#E8EEFF] px-3 py-1.5 text-xs font-semibold text-[#123D7A] transition-colors hover:bg-[#dce5ff]"
                          >
                            Cập nhật
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-sm text-[#8994A8]">
                    {loading
                      ? 'Đang tải danh sách đơn đặt phòng...'
                      : 'Không tìm thấy đơn đặt phòng nào.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[#E4E9F2] px-5 py-3.5 text-xs text-[#5B677D]">
          <span>
            Trang <strong className="text-[#172033]">{page}</strong> / {totalPages} ({total} đơn)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E4E9F2] bg-white px-3 font-medium text-[#172033] hover:bg-[#F5F7FC] disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Trước
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E4E9F2] bg-white px-3 font-medium text-[#172033] hover:bg-[#F5F7FC] disabled:opacity-45"
            >
              Sau
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Approve Booking Modal */}
      <Modal
        open={confirmingBooking !== null}
        title="Duyệt đơn đặt phòng"
        subtitle={
          confirmingBooking
            ? `${confirmingBooking.bookingCode} · ${confirmingBooking.hotelName}`
            : undefined
        }
        onClose={() => {
          if (!confirmingPayment) setConfirmingBooking(null);
        }}
      >
        {confirmingBooking ? (
          <div className="space-y-4">
            {confirmError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#E54848]">
                {confirmError}
              </div>
            ) : null}

            <div className="rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] p-4 text-xs text-[#5B677D]">
              <div className="flex justify-between py-1">
                <span>Khách hàng</span>
                <span className="font-semibold text-[#172033]">
                  {confirmingBooking.customerName}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Khách sạn & Phòng</span>
                <span className="font-semibold text-[#172033]">
                  {confirmingBooking.hotelName} · {confirmingBooking.roomType}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Trạng thái thanh toán</span>
                <span
                  className={`font-semibold ${
                    confirmingBooking.paymentStatus === 'SUCCEEDED'
                      ? 'text-[#16A36A]'
                      : 'text-amber-700'
                  }`}
                >
                  {confirmingBooking.paymentStatus === 'SUCCEEDED'
                    ? 'Đã thanh toán'
                    : 'Chờ thanh toán'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Tổng tiền</span>
                <span className="text-sm font-bold text-[#123D7A]">
                  {formatCurrency(confirmingBooking.totalPrice)}
                </span>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#5B677D]">
              Xác nhận duyệt phòng cho đơn này? Trạng thái đặt phòng sẽ chuyển sang{' '}
              <strong className="text-[#16A36A]">Đã xác nhận</strong> và gửi thông báo ngay tới
              ứng dụng của khách hàng.
            </p>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={confirmingPayment}
                onClick={() => setConfirmingBooking(null)}
                className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#5B677D] hover:bg-[#F5F7FC] disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={confirmingPayment}
                onClick={() => void handleApproveBooking()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#123D7A] px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {confirmingPayment ? 'Đang duyệt...' : 'Duyệt đặt phòng'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Update Status Modal */}
      <Modal
        open={editingBooking !== null}
        title="Cập nhật trạng thái đơn"
        subtitle={
          editingBooking
            ? `${editingBooking.bookingCode} · ${editingBooking.hotelName} (${editingBooking.customerName})`
            : undefined
        }
        onClose={() => setEditingBooking(null)}
      >
        {editingBooking ? (
          <form onSubmit={handleSaveStatus} className="space-y-4">
            {modalError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#E54848]">
                {modalError}
              </div>
            ) : null}

            <div className="rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] p-4 text-xs text-[#5B677D]">
              <div className="flex justify-between py-1">
                <span>Loại phòng</span>
                <span className="font-semibold text-[#172033]">{editingBooking.roomType}</span>
              </div>
              <div className="flex justify-between py-1">
                <span>Thời gian</span>
                <span className="font-semibold text-[#172033]">
                  {formatDate(editingBooking.checkIn)} – {formatDate(editingBooking.checkOut)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span>Tổng tiền</span>
                <span className="font-semibold text-[#123D7A]">
                  {formatCurrency(editingBooking.totalPrice)}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#172033]">
                Trạng thái mới
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as BookingStatus)}
                className="h-11 w-full rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm text-[#172033] outline-none focus:border-[#123D7A]"
              >
                <option value={BOOKING_STATUS.PENDING}>Chờ xác nhận (pending)</option>
                <option value={BOOKING_STATUS.CONFIRMED}>Đã xác nhận (confirmed)</option>
                <option value={BOOKING_STATUS.COMPLETED}>Hoàn thành (completed)</option>
                <option value={BOOKING_STATUS.CANCELLED}>Đã hủy (cancelled)</option>
              </select>
              <p className="mt-1.5 text-xs text-[#8994A8]">
                Hệ thống sẽ tự động gửi thông báo trạng thái mới vào tài khoản khách hàng.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#5B677D] hover:bg-[#F5F7FC]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-xl bg-[#123D7A] px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu trạng thái'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
