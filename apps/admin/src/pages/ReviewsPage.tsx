import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Star, Trash2 } from 'lucide-react';
import { AdminHotelItem, AdminReviewItem } from '@hotel-booking/shared';
import { adminService, getApiErrorMessage } from '../services/admin.service';
import { formatDate } from '../utils/format';

export function ReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewItem[]>([]);
  const [hotels, setHotels] = useState<AdminHotelItem[]>([]);

  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [hotelFilter, setHotelFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    adminService
      .getHotels()
      .then(setHotels)
      .catch(() => setHotels([]));
  }, []);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getReviews({
        rating: ratingFilter ? Number(ratingFilter) : undefined,
        hotelId: hotelFilter ? Number(hotelFilter) : undefined,
        search: search.trim() || undefined,
      });
      setReviews(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách đánh giá.'));
    } finally {
      setLoading(false);
    }
  }, [ratingFilter, hotelFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadReviews();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadReviews]);

  const handleDelete = async (review: AdminReviewItem) => {
    const ok = window.confirm(
      `Xóa đánh giá ${review.rating}★ của "${review.userName}" tại "${review.hotelName}"? Điểm trung bình khách sạn sẽ tự động được tính lại.`,
    );
    if (!ok) return;

    setDeletingId(review.id);
    try {
      await adminService.deleteReview(review.id);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa đánh giá.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Reviews</h1>
          <p className="mt-1 text-sm text-[#5B677D]">
            Kiểm duyệt đánh giá khách hàng ({reviews.length}) và tự động đồng bộ điểm sao khách sạn
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReviews()}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#172033] hover:bg-[#F5F7FC] disabled:opacity-60"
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
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo nội dung bình luận, tên khách hàng hoặc khách sạn..."
            className="h-10 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] pl-10 pr-4 text-sm text-[#172033] placeholder-[#8994A8] outline-none focus:border-[#123D7A] focus:bg-white"
          />
        </div>

        <select
          value={hotelFilter}
          onChange={(e) => setHotelFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm font-medium text-[#172033] outline-none focus:border-[#123D7A]"
        >
          <option value="">Tất cả khách sạn</option>
          {hotels.map((h) => (
            <option key={h.id} value={String(h.id)}>
              {h.name}
            </option>
          ))}
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm font-medium text-[#172033] outline-none focus:border-[#123D7A]"
        >
          <option value="">Tất cả số sao</option>
          <option value="5">5 sao</option>
          <option value="4">4 sao</option>
          <option value="3">3 sao</option>
          <option value="2">2 sao</option>
          <option value="1">1 sao</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E54848]">
          {error}
        </div>
      ) : null}

      {/* Reviews Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E9F2] bg-[#F5F7FC] text-xs font-semibold text-[#5B677D]">
                <th className="px-5 py-3.5">Khách hàng</th>
                <th className="px-5 py-3.5">Khách sạn</th>
                <th className="px-5 py-3.5">Số sao</th>
                <th className="px-5 py-3.5">Bình luận</th>
                <th className="px-5 py-3.5">Ngày gửi</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F2] text-sm">
              {reviews.length > 0 ? (
                reviews.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-[#F5F7FC]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#172033]">{r.userName}</p>
                      <p className="text-xs text-[#5B677D]">{r.userEmail}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-[#172033]">{r.hotelName}</td>
                    <td className="px-5 py-4">
                      <div className="inline-flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= r.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-[#E4E9F2]'
                            }`}
                          />
                        ))}
                        <span className="ml-1.5 text-xs font-semibold text-[#172033]">
                          {r.rating}.0
                        </span>
                      </div>
                    </td>
                    <td className="max-w-sm px-5 py-4 text-xs leading-relaxed text-[#5B677D]">
                      {r.comment || '—'}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#5B677D]">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        disabled={deletingId === r.id}
                        onClick={() => void handleDelete(r)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#E54848] hover:bg-red-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingId === r.id ? 'Đang xóa...' : 'Xóa'}
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-[#8994A8]">
                    {loading ? 'Đang tải danh sách đánh giá...' : 'Chưa có đánh giá nào.'}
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
