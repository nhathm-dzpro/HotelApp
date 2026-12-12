import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BedDouble, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { AdminHotelItem, Room } from '@hotel-booking/shared';
import { adminService, getApiErrorMessage } from '../services/admin.service';
import { Modal } from '../components/Modal';
import { formatCurrency } from '../utils/format';

interface HotelFormState {
  name: string;
  city: string;
  address: string;
  rating: string;
  thumbnailUrl: string;
  description: string;
}

interface RoomFormState {
  roomType: string;
  price: string;
  capacity: string;
  quantity: string;
  imageUrl: string;
}

const EMPTY_HOTEL_FORM: HotelFormState = {
  name: '',
  city: '',
  address: '',
  rating: '4.5',
  thumbnailUrl: '',
  description: '',
};

const EMPTY_ROOM_FORM: RoomFormState = {
  roomType: '',
  price: '',
  capacity: '2',
  quantity: '5',
  imageUrl: '',
};

export function HotelsPage() {
  const [hotels, setHotels] = useState<AdminHotelItem[]>([]);
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Hotel Add/Edit Modal
  const [hotelModalOpen, setHotelModalOpen] = useState(false);
  const [editingHotel, setEditingHotel] = useState<AdminHotelItem | null>(null);
  const [hotelForm, setHotelForm] = useState<HotelFormState>(EMPTY_HOTEL_FORM);
  const [savingHotel, setSavingHotel] = useState(false);
  const [hotelModalError, setHotelModalError] = useState<string | null>(null);

  // Rooms Modal
  const [roomsModalHotelId, setRoomsModalHotelId] = useState<number | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomForm, setRoomForm] = useState<RoomFormState>(EMPTY_ROOM_FORM);
  const [savingRoom, setSavingRoom] = useState(false);
  const [roomModalError, setRoomModalError] = useState<string | null>(null);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getHotels({
        search: search.trim() || undefined,
        city: cityFilter || undefined,
        minRating: ratingFilter ? Number(ratingFilter) : undefined,
      });
      setHotels(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể tải danh sách khách sạn.'));
    } finally {
      setLoading(false);
    }
  }, [search, cityFilter, ratingFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadHotels();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadHotels]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    hotels.forEach((h) => set.add(h.city));
    return Array.from(set).sort();
  }, [hotels]);

  const activeRoomsHotel = useMemo(
    () => hotels.find((h) => h.id === roomsModalHotelId) ?? null,
    [hotels, roomsModalHotelId],
  );

  // Hotel CRUD handlers
  const openAddHotel = () => {
    setEditingHotel(null);
    setHotelForm(EMPTY_HOTEL_FORM);
    setHotelModalError(null);
    setHotelModalOpen(true);
  };

  const openEditHotel = (hotel: AdminHotelItem) => {
    setEditingHotel(hotel);
    setHotelForm({
      name: hotel.name,
      city: hotel.city,
      address: hotel.address,
      rating: String(hotel.rating),
      thumbnailUrl: hotel.thumbnailUrl ?? '',
      description: hotel.description ?? '',
    });
    setHotelModalError(null);
    setHotelModalOpen(true);
  };

  const handleSaveHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHotel(true);
    setHotelModalError(null);
    try {
      const payload = {
        name: hotelForm.name.trim(),
        city: hotelForm.city.trim(),
        address: hotelForm.address.trim(),
        rating: Number(hotelForm.rating) || 4.5,
        thumbnailUrl: hotelForm.thumbnailUrl.trim() || '',
        description: hotelForm.description.trim() || '',
      };

      if (editingHotel) {
        await adminService.updateHotel(editingHotel.id, payload);
      } else {
        await adminService.createHotel(payload);
      }
      setHotelModalOpen(false);
      await loadHotels();
    } catch (err) {
      setHotelModalError(getApiErrorMessage(err, 'Không thể lưu thông tin khách sạn.'));
    } finally {
      setSavingHotel(false);
    }
  };

  const handleDeleteHotel = async (hotel: AdminHotelItem) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa khách sạn "${hotel.name}"?`)) return;
    try {
      await adminService.deleteHotel(hotel.id);
      setHotels((prev) => prev.filter((h) => h.id !== hotel.id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Không thể xóa khách sạn.'));
    }
  };

  // Room CRUD handlers
  const openRoomsModal = (hotel: AdminHotelItem) => {
    setRoomsModalHotelId(hotel.id);
    setEditingRoom(null);
    setRoomForm(EMPTY_ROOM_FORM);
    setRoomModalError(null);
  };

  const startEditRoom = (room: Room) => {
    setEditingRoom(room);
    setRoomForm({
      roomType: room.roomType,
      price: String(room.price),
      capacity: String(room.capacity),
      quantity: String(room.quantity),
      imageUrl: room.images[0]?.imageUrl ?? '',
    });
    setRoomModalError(null);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoomsHotel) return;

    setSavingRoom(true);
    setRoomModalError(null);
    try {
      const payload = {
        roomType: roomForm.roomType.trim(),
        price: Number(roomForm.price),
        capacity: Number(roomForm.capacity),
        quantity: Number(roomForm.quantity),
        imageUrl: roomForm.imageUrl.trim() || '',
      };

      if (editingRoom) {
        await adminService.updateRoom(editingRoom.id, payload);
      } else {
        await adminService.createRoom(activeRoomsHotel.id, payload);
      }
      setEditingRoom(null);
      setRoomForm(EMPTY_ROOM_FORM);
      await loadHotels();
    } catch (err) {
      setRoomModalError(getApiErrorMessage(err, 'Không thể lưu thông tin phòng.'));
    } finally {
      setSavingRoom(false);
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    if (!window.confirm(`Xóa loại phòng "${room.roomType}"?`)) return;
    try {
      await adminService.deleteRoom(room.id);
      if (editingRoom?.id === room.id) {
        setEditingRoom(null);
        setRoomForm(EMPTY_ROOM_FORM);
      }
      await loadHotels();
    } catch (err) {
      setRoomModalError(getApiErrorMessage(err, 'Không thể xóa loại phòng.'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172033]">Hotels & Rooms</h1>
          <p className="mt-1 text-sm text-[#5B677D]">
            Quản lý danh sách khách sạn ({hotels.length}) và cấu hình loại phòng, giá niêm yết
          </p>
        </div>

        <button
          type="button"
          onClick={openAddHotel}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#123D7A] px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Add Hotel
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
            placeholder="Tìm khách sạn theo tên, địa chỉ, thành phố..."
            className="h-10 w-full rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] pl-10 pr-4 text-sm text-[#172033] placeholder-[#8994A8] outline-none focus:border-[#123D7A] focus:bg-white"
          />
        </div>

        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm font-medium text-[#172033] outline-none focus:border-[#123D7A]"
        >
          <option value="">Tất cả thành phố</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-3.5 text-sm font-medium text-[#172033] outline-none focus:border-[#123D7A]"
        >
          <option value="">Tất cả hạng sao</option>
          <option value="4.5">Từ 4.5★ trở lên</option>
          <option value="4">Từ 4.0★ trở lên</option>
          <option value="3">Từ 3.0★ trở lên</option>
        </select>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#E54848]">
          {error}
        </div>
      ) : null}

      {/* Hotels Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4E9F2] bg-white shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E4E9F2] bg-[#F5F7FC] text-xs font-semibold text-[#5B677D]">
                <th className="px-5 py-3.5">Khách sạn</th>
                <th className="px-5 py-3.5">Thành phố</th>
                <th className="px-5 py-3.5">Đánh giá</th>
                <th className="px-5 py-3.5">Phòng & Giá từ</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F2] text-sm">
              {hotels.length > 0 ? (
                hotels.map((hotel) => (
                  <tr key={hotel.id} className="transition-colors hover:bg-[#F5F7FC]/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        {hotel.thumbnailUrl ? (
                          <img
                            src={hotel.thumbnailUrl}
                            alt={hotel.name}
                            className="h-12 w-16 shrink-0 rounded-xl object-cover bg-[#E8EEFF]"
                          />
                        ) : (
                          <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-xl bg-[#E8EEFF] text-xs font-semibold text-[#123D7A]">
                            Hotel
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#172033]">{hotel.name}</p>
                          <p className="truncate text-xs text-[#5B677D]">{hotel.address}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[#172033]">{hotel.city}</td>
                    <td className="px-5 py-4">
                      <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span>{hotel.rating.toFixed(1)}</span>
                        <span className="font-normal text-[#5B677D]">({hotel.reviewsCount})</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#172033]">
                        {hotel.minPrice !== undefined
                          ? `${formatCurrency(hotel.minPrice)} / đêm`
                          : 'Chưa có phòng'}
                      </p>
                      <p className="text-xs text-[#5B677D]">{hotel.roomsCount} loại phòng</p>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openRoomsModal(hotel)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EEFF] px-3 py-1.5 text-xs font-semibold text-[#123D7A] hover:bg-[#dce5ff]"
                        >
                          <BedDouble className="h-3.5 w-3.5" />
                          Phòng ({hotel.roomsCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditHotel(hotel)}
                          title="Chỉnh sửa"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E9F2] text-[#5B677D] hover:bg-[#F5F7FC] hover:text-[#172033]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteHotel(hotel)}
                          title="Xóa"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E9F2] text-[#E54848] hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-sm text-[#8994A8]">
                    {loading ? 'Đang tải danh sách khách sạn...' : 'Chưa có khách sạn nào.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Hotel Modal */}
      <Modal
        open={hotelModalOpen}
        title={editingHotel ? 'Chỉnh sửa Khách sạn' : 'Thêm Khách sạn mới'}
        maxWidthClass="max-w-xl"
        onClose={() => setHotelModalOpen(false)}
      >
        <form onSubmit={handleSaveHotel} className="space-y-4">
          {hotelModalError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#E54848]">
              {hotelModalError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#172033]">
                Tên khách sạn *
              </label>
              <input
                type="text"
                required
                value={hotelForm.name}
                onChange={(e) => setHotelForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="VD: InterContinental Da Nang Sun Peninsula"
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#172033]">
                Thành phố *
              </label>
              <input
                type="text"
                required
                value={hotelForm.city}
                onChange={(e) => setHotelForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="VD: Đà Nẵng"
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#172033]">
                Điểm sao (0 – 5)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="5"
                value={hotelForm.rating}
                onChange={(e) => setHotelForm((f) => ({ ...f, rating: e.target.value }))}
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#172033]">Địa chỉ *</label>
              <input
                type="text"
                required
                value={hotelForm.address}
                onChange={(e) => setHotelForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="VD: Bãi Bắc, Bán đảo Sơn Trà"
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#172033]">
                URL Ảnh bìa
              </label>
              <input
                type="url"
                value={hotelForm.thumbnailUrl}
                onChange={(e) => setHotelForm((f) => ({ ...f, thumbnailUrl: e.target.value }))}
                placeholder="https://images.unsplash.com/..."
                className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3.5 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[#172033]">Mô tả</label>
              <textarea
                rows={3}
                value={hotelForm.description}
                onChange={(e) => setHotelForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Mô tả không gian, tiện ích nổi bật của khách sạn..."
                className="w-full rounded-xl border border-[#E4E9F2] p-3 text-sm outline-none focus:border-[#123D7A]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setHotelModalOpen(false)}
              className="h-10 rounded-xl border border-[#E4E9F2] bg-white px-4 text-sm font-medium text-[#5B677D] hover:bg-[#F5F7FC]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={savingHotel}
              className="h-10 rounded-xl bg-[#123D7A] px-5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              {savingHotel ? 'Đang lưu...' : editingHotel ? 'Lưu thay đổi' : 'Thêm khách sạn'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Rooms Modal */}
      <Modal
        open={activeRoomsHotel !== null}
        title={activeRoomsHotel ? `Loại phòng — ${activeRoomsHotel.name}` : 'Quản lý phòng'}
        subtitle="Thêm mới, chỉnh sửa giá hoặc xóa loại phòng trực tiếp"
        maxWidthClass="max-w-2xl"
        onClose={() => setRoomsModalHotelId(null)}
      >
        {activeRoomsHotel ? (
          <div className="space-y-6">
            {roomModalError ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#E54848]">
                {roomModalError}
              </div>
            ) : null}

            {/* Existing Rooms List */}
            <div className="space-y-2.5">
              {activeRoomsHotel.rooms.length > 0 ? (
                activeRoomsHotel.rooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E4E9F2] bg-[#F5F7FC] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#172033]">{room.roomType}</p>
                      <p className="mt-0.5 text-xs text-[#5B677D]">
                        {formatCurrency(room.price)} / đêm · Tối đa {room.capacity} khách ·{' '}
                        {room.quantity} phòng
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEditRoom(room)}
                        className="rounded-lg border border-[#E4E9F2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#123D7A] hover:bg-[#E8EEFF]"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteRoom(room)}
                        className="rounded-lg border border-[#E4E9F2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#E54848] hover:bg-red-50"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="rounded-xl border border-dashed border-[#E4E9F2] py-6 text-center text-xs text-[#8994A8]">
                  Khách sạn chưa có loại phòng nào. Thêm phòng mới bên dưới.
                </p>
              )}
            </div>

            {/* Inline Add / Edit Room Form */}
            <form
              onSubmit={handleSaveRoom}
              className="rounded-2xl border border-[#E4E9F2] bg-white p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-[#172033]">
                  {editingRoom ? `Sửa phòng: ${editingRoom.roomType}` : 'Thêm loại phòng mới'}
                </h4>
                {editingRoom ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRoom(null);
                      setRoomForm(EMPTY_ROOM_FORM);
                    }}
                    className="text-xs font-medium text-[#3975C6] hover:underline"
                  >
                    Hủy sửa
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5B677D]">
                    Tên loại phòng *
                  </label>
                  <input
                    type="text"
                    required
                    value={roomForm.roomType}
                    onChange={(e) => setRoomForm((f) => ({ ...f, roomType: e.target.value }))}
                    placeholder="VD: Deluxe Ocean View"
                    className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3 text-sm outline-none focus:border-[#123D7A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5B677D]">
                    Giá mỗi đêm (VND) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1000"
                    value={roomForm.price}
                    onChange={(e) => setRoomForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder="2500000"
                    className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3 text-sm outline-none focus:border-[#123D7A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5B677D]">
                    Sức chứa (khách) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="20"
                    value={roomForm.capacity}
                    onChange={(e) => setRoomForm((f) => ({ ...f, capacity: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3 text-sm outline-none focus:border-[#123D7A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5B677D]">
                    Số lượng phòng *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={roomForm.quantity}
                    onChange={(e) => setRoomForm((f) => ({ ...f, quantity: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3 text-sm outline-none focus:border-[#123D7A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-[#5B677D]">
                    URL Ảnh phòng (tùy chọn)
                  </label>
                  <input
                    type="url"
                    value={roomForm.imageUrl}
                    onChange={(e) => setRoomForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="https://images.unsplash.com/..."
                    className="h-10 w-full rounded-xl border border-[#E4E9F2] px-3 text-sm outline-none focus:border-[#123D7A]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={savingRoom}
                  className="h-9 rounded-xl bg-[#123D7A] px-4 text-xs font-semibold text-white hover:opacity-95 disabled:opacity-60"
                >
                  {savingRoom ? 'Đang lưu...' : editingRoom ? 'Cập nhật phòng' : 'Thêm phòng'}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
