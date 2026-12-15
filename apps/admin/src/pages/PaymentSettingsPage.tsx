import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Landmark, QrCode, Save } from 'lucide-react';
import { VIETQR_BANKS } from '@hotel-booking/shared';
import { adminService, getApiErrorMessage } from '../services/admin.service';
import { formatDate } from '../utils/format';

function normalizePreviewAccountName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

export function PaymentSettingsPage() {
  const [bankId, setBankId] = useState('MB');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [isConfigured, setIsConfigured] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    adminService
      .getPaymentConfig()
      .then((cfg) => {
        if (cfg.bankId) setBankId(cfg.bankId);
        if (cfg.accountNumber) setAccountNumber(cfg.accountNumber);
        if (cfg.accountName) setAccountName(cfg.accountName);
        setIsConfigured(cfg.isConfigured);
        setUpdatedAt(cfg.updatedAt ?? null);
      })
      .catch((err) => {
        setError(getApiErrorMessage(err, 'Không thể tải cấu hình tài khoản ngân hàng.'));
      })
      .finally(() => setLoading(false));
  }, []);

  const normalizedName = useMemo(() => normalizePreviewAccountName(accountName), [accountName]);
  const selectedBank = useMemo(
    () => VIETQR_BANKS.find((b) => b.bankId === bankId),
    [bankId],
  );

  const previewQrUrl = useMemo(() => {
    const cleanAcc = accountNumber.trim();
    if (!bankId || cleanAcc.length < 4 || normalizedName.length < 2) return null;
    const sampleOrder = 'HOTEL999';
    return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(cleanAcc)}-compact2.png?amount=2000&addInfo=${encodeURIComponent(sampleOrder)}&accountName=${encodeURIComponent(normalizedName)}`;
  }, [bankId, accountNumber, normalizedName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const cleanAcc = accountNumber.trim();
    if (!bankId) {
      setError('Vui lòng chọn ngân hàng nhận tiền.');
      return;
    }
    if (!/^[0-9A-Za-z]{4,30}$/.test(cleanAcc)) {
      setError('Số tài khoản phải từ 4–30 ký tự (chỉ gồm chữ hoặc số, không có khoảng trắng).');
      return;
    }
    if (normalizedName.length < 2) {
      setError('Vui lòng nhập tên chủ tài khoản hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const saved = await adminService.savePaymentConfig({
        bankId,
        accountNumber: cleanAcc,
        accountName: normalizedName,
      });
      setBankId(saved.bankId);
      setAccountNumber(saved.accountNumber);
      setAccountName(saved.accountName);
      setIsConfigured(saved.isConfigured);
      setUpdatedAt(saved.updatedAt ?? null);
      setSuccessMsg('Đã lưu cấu hình tài khoản ngân hàng nhận tiền thành công!');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể lưu cấu hình tài khoản ngân hàng.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">
            Cài đặt thanh toán VietQR
          </h1>
          <p className="mt-1 text-sm text-[#5B677D]">
            Cấu hình tài khoản ngân hàng nhận tiền tự động sinh mã VietQR cho toàn bộ đơn đặt phòng
            trên ứng dụng Mobile
          </p>
        </div>

        {isConfigured ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E8F7EF] px-3.5 py-1.5 text-xs font-semibold text-[#16A36A]">
            <CheckCircle2 className="h-4 w-4" />
            Đã kích hoạt VietQR
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-700">
            Chưa cấu hình tài khoản nhận tiền
          </div>
        )}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E54848]">
          {error}
        </div>
      ) : null}

      {successMsg ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#E8F7EF] px-4 py-3 text-sm font-medium text-[#16A36A]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Bank Config Form */}
        <div className="rounded-2xl border border-[#E4E9F2] bg-white p-6 shadow-subtle lg:col-span-7">
          <div className="mb-5 flex items-center gap-3 border-b border-[#E4E9F2] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#123D7A]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#172033]">
                Thông tin tài khoản ngân hàng nhận tiền
              </h2>
              <p className="text-xs text-[#5B677D]">
                {updatedAt
                  ? `Cập nhật lần cuối: ${formatDate(updatedAt)}`
                  : 'Nhập thông tin chính xác để khách hàng quét mã chuyển khoản'}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#8994A8]">Đang tải cấu hình...</div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#172033]">
                  Ngân hàng (chuẩn VietQR)
                </label>
                <select
                  value={bankId}
                  onChange={(e) => setBankId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm text-[#172033] outline-none transition-colors focus:border-[#123D7A]"
                >
                  {VIETQR_BANKS.map((bank) => (
                    <option key={bank.bankId} value={bank.bankId}>
                      {bank.shortName} ({bank.bankId}) — {bank.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#172033]">
                  Số tài khoản
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\s+/g, ''))}
                  placeholder="Ví dụ: 0123456789"
                  className="h-11 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] px-3.5 text-sm font-medium text-[#172033] placeholder-[#8994A8] outline-none transition-colors focus:border-[#123D7A] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#172033]">
                  Tên chủ tài khoản
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Ví dụ: NGUYEN VAN A"
                  className="h-11 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] px-3.5 text-sm font-medium text-[#172033] placeholder-[#8994A8] outline-none transition-colors focus:border-[#123D7A] focus:bg-white"
                />
                {accountName.trim() ? (
                  <p className="mt-1.5 text-xs text-[#5B677D]">
                    Chuẩn hóa tự động:{' '}
                    <span className="font-semibold text-[#123D7A]">{normalizedName}</span>
                  </p>
                ) : null}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#123D7A] px-6 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Đang lưu cấu hình...' : 'Lưu cấu hình'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right: Live VietQR Preview */}
        <div className="rounded-2xl border border-[#E4E9F2] bg-white p-6 shadow-subtle lg:col-span-5">
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#E4E9F2] pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8EEFF] text-[#123D7A]">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#172033]">Xem trước mã VietQR</h2>
              <p className="text-xs text-[#5B677D]">Số tiền mẫu: 2.000 ₫ · Nội dung: HOTEL999</p>
            </div>
          </div>

          {previewQrUrl ? (
            <div className="flex flex-col items-center">
              <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-[#F5F7FC] p-3">
                <img
                  src={previewQrUrl}
                  alt="VietQR Live Preview"
                  className="h-72 w-60 object-contain"
                />
              </div>

              <div className="mt-4 w-full space-y-2 rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] p-4 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B677D]">Ngân hàng</span>
                  <span className="font-semibold text-[#172033]">
                    {selectedBank ? `${selectedBank.shortName} (${selectedBank.bankId})` : bankId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B677D]">Số tài khoản</span>
                  <span className="font-bold text-[#172033]">{accountNumber.trim()}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B677D]">Chủ tài khoản</span>
                  <span className="font-semibold text-[#172033]">{normalizedName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#5B677D]">Số tiền mẫu</span>
                  <span className="font-bold text-[#123D7A]">2.000 ₫</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4E9F2] bg-[#F5F7FC] px-6 text-center">
              <QrCode className="mb-3 h-10 w-10 text-[#8994A8]" />
              <p className="text-sm font-semibold text-[#172033]">Chưa có dữ liệu xem trước</p>
              <p className="mt-1 text-xs text-[#5B677D]">
                Nhập đầy đủ Số tài khoản và Tên chủ tài khoản ở bên trái để xem trước mã VietQR
                trực tiếp.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
