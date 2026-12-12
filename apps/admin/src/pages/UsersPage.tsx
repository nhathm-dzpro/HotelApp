import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, RefreshCw, Search } from 'lucide-react';
import { AdminUserItem, USER_ROLES, UserRole } from '@hotel-booking/shared';
import { adminService, getApiErrorMessage } from '../services/admin.service';
import { Modal } from '../components/Modal';
import { formatDate, getInitials } from '../utils/format';

export function UsersPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'' | UserRole>('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit User Modal
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>(USER_ROLES.CUSTOMER);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getUsers({
        role: roleFilter || undefined,
        search: search.trim() || undefined,
      });
      setUsers(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách người dùng.'));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadUsers();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const openEditModal = (user: AdminUserItem) => {
    setEditingUser(user);
    setFullName(user.fullName);
    setPhone(user.phone ?? '');
    setRole(user.role);
    setModalError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    setSaving(true);
    setModalError(null);
    try {
      const updated = await adminService.updateUser(editingUser.id, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        role,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditingUser(null);
    } catch (err) {
      setModalError(getApiErrorMessage(err, 'Không thể cập nhật người dùng.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Users</h1>
          <p className="mt-1 text-sm text-[#5B677D]">
            Quản lý tài khoản khách hàng ({users.length}) và phân quyền quản trị
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadUsers()}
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
            placeholder="Tìm theo họ tên, email hoặc số điện thoại..."
            className="h-10 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] pl-10 pr-4 text-sm text-[#172033] placeholder-[#8994A8] outline-none focus:border-[#123D7A] focus:bg-white"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as '' | UserRole)}
          className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm font-medium text-[#172033] outline-none focus:border-[#123D7A]"
        >
          <option value="">Tất cả vai trò</option>
          <option value={USER_ROLES.CUSTOMER}>Khách hàng (customer)</option>
          <option value={USER_ROLES.ADMIN}>Quản trị viên (admin)</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E54848]">
          {error}
        </div>
      ) : null}

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E9F2] bg-[#F5F7FC] text-xs font-semibold text-[#5B677D]">
                <th className="px-5 py-3.5">Người dùng</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Số điện thoại</th>
                <th className="px-5 py-3.5">Vai trò</th>
                <th className="px-5 py-3.5 text-center">Số đơn</th>
                <th className="px-5 py-3.5">Ngày tạo</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F2] text-sm">
              {users.length > 0 ? (
                users.map((u) => {
                  const isAdmin = u.role === USER_ROLES.ADMIN;
                  return (
                    <tr key={u.id} className="transition-colors hover:bg-[#F5F7FC]/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8EEFF] text-xs font-bold text-[#123D7A]">
                            {getInitials(u.fullName)}
                          </div>
                          <span className="font-semibold text-[#172033]">{u.fullName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[#5B677D]">{u.email}</td>
                      <td className="px-5 py-4 text-[#5B677D]">{u.phone || '—'}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isAdmin
                              ? 'bg-[#E8EEFF] text-[#123D7A]'
                              : 'bg-[#F5F7FC] text-[#5B677D]'
                          }`}
                        >
                          {isAdmin ? 'Admin' : 'Customer'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center font-semibold text-[#172033]">
                        {u.bookingsCount}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#5B677D]">
                        {formatDate(u.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EEFF] px-3 py-1.5 text-xs font-semibold text-[#123D7A] hover:bg-[#dce5ff]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Chỉnh sửa
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-sm text-[#8994A8]">
                    {loading ? 'Đang tải danh sách người dùng...' : 'Không tìm thấy người dùng nào.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit User Modal */}
      <Modal
        open={editingUser !== null}
        title="Chỉnh sửa người dùng"
        subtitle={editingUser?.email}
        onClose={() => setEditingUser(null)}
      >
        {editingUser ? (
          <form onSubmit={handleSave} className="space-y-4">
            {modalError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#E54848]">
                {modalError}
              </div>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#172033]">Họ và tên *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#172033]">
                Số điện thoại
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901234567"
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#172033]">Vai trò</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="h-10 w-full rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm outline-none focus:border-[#123D7A]"
              >
                <option value={USER_ROLES.CUSTOMER}>Khách hàng (customer)</option>
                <option value={USER_ROLES.ADMIN}>Quản trị viên (admin)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#5B677D] hover:bg-[#F5F7FC]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-xl bg-[#123D7A] px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
