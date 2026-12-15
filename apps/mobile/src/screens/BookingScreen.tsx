import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  BookedSlot,
  BookingType,
  HotelDetail,
  PaymentMethodDTO,
  Room,
} from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { hotelService } from '../services/hotel.service';
import { bookingService } from '../services/booking.service';
import { BookingApiError, useBookingStore } from '../store/bookingStore';
import { usePaymentMethodStore } from '../store/paymentMethodStore';
import { useAuth } from '../hooks/useAuth';
import {
  addDaysIso,
  addDaysToIso,
  addHoursToTimeSlot,
  buildLocalDateTimeIso,
  diffDaysIso,
  formatShortDate,
  getTodayIso,
  toIsoDateString,
} from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { generateIdempotencyKey } from '../utils/idempotency';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Booking'>;
type PickerTarget = 'checkIn' | 'checkOut' | null;

type SelectedPaymentChoice =
  | { kind: 'LINKED'; method: PaymentMethodDTO }
  | { kind: 'GATEWAY'; provider: 'VIETQR' | 'VNPAY' | 'MOMO'; label: string };

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const HOURLY_TIME_SLOTS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
const HOURLY_DURATIONS = [1, 2, 3, 4];

function parseSlotLocalMs(isoDate: string, timeSlot: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  const [hh, mm] = timeSlot.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).getTime();
}

function isRangeOverlappingBooked(
  startMs: number,
  endMs: number,
  slots: BookedSlot[],
): boolean {
  for (const s of slots) {
    const existingStart = new Date(s.checkIn).getTime();
    const existingEnd = new Date(s.checkOut).getTime();
    if (
      !Number.isNaN(existingStart) &&
      !Number.isNaN(existingEnd) &&
      existingStart < endMs &&
      existingEnd > startMs
    ) {
      return true;
    }
  }
  return false;
}

const GATEWAY_OPTIONS: {
  id: 'VIETQR' | 'VNPAY' | 'MOMO';
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: 'VIETQR',
    title: 'Chuyển khoản VietQR 24/7',
    subtitle: 'Quét mã VietQR ngân hàng · Tự động xác nhận sau vài giây',
    icon: 'qr-code-outline',
  },
  {
    id: 'VNPAY',
    title: 'VNPay QR / E-Wallet',
    subtitle: 'Quét mã VietQR / thẻ ATM ngân hàng nội địa',
    icon: 'card-outline',
  },
  {
    id: 'MOMO',
    title: 'MoMo QR Gateway',
    subtitle: 'Thanh toán nhanh bằng mã QR chuyển khoản',
    icon: 'wallet-outline',
  },
];

function buildMonthCells(year: number, month: number): (string | null)[] {
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [];

  for (let i = 0; i < firstDayOfWeek; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(toIsoDateString(new Date(year, month, day)));
  }
  return cells;
}

export function BookingScreen({ route, navigation }: Props) {
  const { hotelId, roomId: initialRoomId, bookingType: initialBookingType } = route.params;
  const { logout } = useAuth();
  const createBooking = useBookingStore((s) => s.createBooking);
  const isSubmitting = useBookingStore((s) => s.isLoading);
  const { methods: linkedMethods, fetchMethods } = usePaymentMethodStore();

  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [loadingHotel, setLoadingHotel] = useState(true);
  const [selectedRoomId, setSelectedRoomId] = useState<number | undefined>(initialRoomId);
  const [bookingType, setBookingType] = useState<BookingType>(initialBookingType ?? 'OVERNIGHT');
  const [startTime, setStartTime] = useState<string>('14:00');
  const [durationHours, setDurationHours] = useState<number>(2);
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [paymentChoice, setPaymentChoice] = useState<SelectedPaymentChoice>({
    kind: 'GATEWAY',
    provider: 'VIETQR',
    label: 'Chuyển khoản VietQR 24/7',
  });

  const todayIso = useMemo(() => getTodayIso(), []);
  const [checkIn, setCheckIn] = useState<string>(todayIso);
  const [checkOut, setCheckOut] = useState<string>(() => addDaysIso(2));
  const [guests, setGuests] = useState<number>(2);

  // Calendar modal state
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);
  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  useEffect(() => {
    hotelService
      .getHotelDetail(hotelId)
      .then((data) => {
        setHotel(data);
        if (data.rooms.length > 0) {
          const matched = data.rooms.find((r) => r.id === initialRoomId) ?? data.rooms[0];
          setSelectedRoomId(matched.id);
          setGuests((prev) => Math.min(prev, matched.capacity));
          if (!matched.supportsHourly || !matched.hourlyPrice) {
            setBookingType('OVERNIGHT');
          } else if (initialBookingType === 'HOURLY') {
            setBookingType('HOURLY');
          }
        }
      })
      .catch(() => setHotel(null))
      .finally(() => setLoadingHotel(false));
  }, [hotelId, initialRoomId, initialBookingType]);

  useFocusEffect(
    useCallback(() => {
      fetchMethods().then((loaded) => {
        if (loaded.length > 0) {
          setPaymentChoice((current) => {
            if (current.kind === 'LINKED') {
              const stillExists = loaded.find((m) => m.id === current.method.id);
              if (stillExists) return { kind: 'LINKED', method: stillExists };
            }
            const defaultMethod = loaded.find((m) => m.isDefault) ?? loaded[0];
            return { kind: 'LINKED', method: defaultMethod };
          });
        }
      });
    }, [fetchMethods]),
  );

  const selectedRoom: Room | undefined = useMemo(
    () => hotel?.rooms.find((r) => r.id === selectedRoomId) ?? hotel?.rooms[0],
    [hotel, selectedRoomId],
  );

  const canBookHourly = Boolean(selectedRoom?.supportsHourly && selectedRoom?.hourlyPrice);
  const effectiveBookingType: BookingType = canBookHourly ? bookingType : 'OVERNIGHT';

  const fetchBookedSlots = useCallback(async (roomId: number, dateIso: string) => {
    setLoadingSlots(true);
    try {
      const slots = await bookingService.getRoomBookedSlots(roomId, dateIso);
      setBookedSlots(slots);
    } catch {
      setBookedSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (effectiveBookingType !== 'HOURLY' || !selectedRoom?.id) {
      setBookedSlots([]);
      return;
    }
    void fetchBookedSlots(selectedRoom.id, checkIn);
  }, [effectiveBookingType, selectedRoom?.id, checkIn, fetchBookedSlots]);

  // Compute availability for each start time slot on selected checkIn date
  const slotStatuses = useMemo(() => {
    const nowMs = Date.now();
    const isToday = checkIn === todayIso;
    return HOURLY_TIME_SLOTS.map((slot) => {
      const slotStartMs = parseSlotLocalMs(checkIn, slot);
      const minEndMs = slotStartMs + 60 * 60 * 1000;
      const isPast = isToday && slotStartMs <= nowMs;
      const isBooked = isRangeOverlappingBooked(slotStartMs, minEndMs, bookedSlots);
      return {
        slot,
        isPast,
        isBooked,
        disabled: isPast || isBooked,
      };
    });
  }, [checkIn, todayIso, bookedSlots]);

  const hasAnyAvailableSlot = useMemo(
    () => slotStatuses.some((s) => !s.disabled),
    [slotStatuses],
  );

  // Auto-select the first available start time when current startTime becomes disabled
  useEffect(() => {
    if (effectiveBookingType !== 'HOURLY') return;
    const current = slotStatuses.find((s) => s.slot === startTime);
    if (!current || current.disabled) {
      const firstOpen = slotStatuses.find((s) => !s.disabled);
      setStartTime(firstOpen ? firstOpen.slot : '');
    }
  }, [effectiveBookingType, slotStatuses, startTime]);

  // Compute availability for each duration (1h, 2h, 3h, 4h) given selected startTime
  const durationStatuses = useMemo(() => {
    if (!startTime) {
      return HOURLY_DURATIONS.map((hr) => ({ hr, isBooked: false, disabled: true }));
    }
    const startMs = parseSlotLocalMs(checkIn, startTime);
    return HOURLY_DURATIONS.map((hr) => {
      const endMs = startMs + hr * 60 * 60 * 1000;
      const isBooked = isRangeOverlappingBooked(startMs, endMs, bookedSlots);
      return {
        hr,
        isBooked,
        disabled: isBooked,
      };
    });
  }, [checkIn, startTime, bookedSlots]);

  // Auto-adjust durationHours if current duration overlaps an existing booking
  useEffect(() => {
    if (effectiveBookingType !== 'HOURLY' || !startTime) return;
    const current = durationStatuses.find((d) => d.hr === durationHours);
    if (!current || current.disabled) {
      const firstOpen = durationStatuses.find((d) => !d.disabled);
      if (firstOpen) {
        setDurationHours(firstOpen.hr);
      }
    }
  }, [effectiveBookingType, startTime, durationStatuses, durationHours]);

  const expectedCheckoutSlot = useMemo(
    () => addHoursToTimeSlot(startTime || '14:00', durationHours),
    [startTime, durationHours],
  );

  const nights = useMemo(() => Math.max(1, diffDaysIso(checkIn, checkOut)), [checkIn, checkOut]);
  const totalPrice =
    effectiveBookingType === 'HOURLY'
      ? Math.round(selectedRoom?.hourlyPrice ?? 0) * durationHours
      : (selectedRoom?.price ?? 0) * nights;

  const monthCells = useMemo(
    () => buildMonthCells(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month],
  );

  const monthLabel = useMemo(() => {
    const d = new Date(viewMonth.year, viewMonth.month, 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [viewMonth.year, viewMonth.month]);

  const openDatePicker = (target: 'checkIn' | 'checkOut') => {
    const baseIso = target === 'checkIn' ? checkIn : checkOut;
    const [y, m] = baseIso.split('-').map(Number);
    if (y && m) {
      setViewMonth({ year: y, month: m - 1 });
    }
    setPickerTarget(target);
  };

  const handleSelectDate = (isoDate: string) => {
    if (pickerTarget === 'checkIn') {
      if (isoDate < todayIso) return;
      setCheckIn(isoDate);
      if (checkOut <= isoDate) {
        setCheckOut(addDaysToIso(isoDate, 1));
      }
    } else if (pickerTarget === 'checkOut') {
      if (isoDate <= checkIn) return;
      setCheckOut(isoDate);
    }
    setPickerTarget(null);
  };

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const handleSelectRoom = (room: Room) => {
    setSelectedRoomId(room.id);
    setGuests((prev) => Math.min(prev, room.capacity));
    if (!room.supportsHourly || !room.hourlyPrice) {
      setBookingType('OVERNIGHT');
    }
  };

  const handleContinue = async () => {
    if (!selectedRoom || !hotel) {
      Alert.alert('Lỗi', 'Vui lòng chọn loại phòng để tiếp tục.');
      return;
    }
    if (effectiveBookingType === 'OVERNIGHT' && checkOut <= checkIn) {
      Alert.alert('Ngày không hợp lệ', 'Ngày trả phòng phải sau ngày nhận phòng.');
      return;
    }
    if (effectiveBookingType === 'HOURLY') {
      if (!startTime || !hasAnyAvailableSlot) {
        Alert.alert(
          'Hết khung giờ trống',
          'Tất cả khung giờ trong ngày này đã được đặt hoặc đã trôi qua. Vui lòng chọn ngày khác.',
        );
        return;
      }
      const selectedDurationStatus = durationStatuses.find((d) => d.hr === durationHours);
      if (!selectedDurationStatus || selectedDurationStatus.disabled) {
        Alert.alert(
          'Khung giờ đã được đặt',
          'Thời lượng bạn chọn bị trùng với lịch đã đặt. Vui lòng chọn thời lượng ngắn hơn hoặc khung giờ khác.',
        );
        return;
      }
    }

    const providerCode =
      paymentChoice.kind === 'LINKED'
        ? paymentChoice.method.providerCode
        : paymentChoice.provider;
    const providerLabel =
      paymentChoice.kind === 'LINKED'
        ? `${paymentChoice.method.providerName} (${paymentChoice.method.maskedAccount})`
        : paymentChoice.label;

    try {
      const booking =
        effectiveBookingType === 'HOURLY'
          ? await createBooking({
              roomId: selectedRoom.id,
              bookingType: 'HOURLY',
              checkIn: buildLocalDateTimeIso(checkIn, startTime),
              durationHours,
              guests,
              paymentMethod: providerCode,
            })
          : await createBooking({
              roomId: selectedRoom.id,
              bookingType: 'OVERNIGHT',
              checkIn,
              checkOut,
              guests,
              paymentMethod: providerCode,
            });

      // Generate a unique Idempotency-Key for this payment checkout
      const idempotencyKey = generateIdempotencyKey(`pay_b${booking.id}`);

      navigation.replace('PaymentGateway', {
        bookingId: booking.id,
        bookingCode: booking.bookingCode,
        hotelName: booking.hotelName || hotel.name,
        roomType: booking.roomType || selectedRoom.roomType,
        bookingType: booking.bookingType,
        durationHours: booking.durationHours,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        totalPrice: booking.totalPrice,
        provider: providerCode,
        providerLabel,
        paymentMethodId:
          paymentChoice.kind === 'LINKED' ? paymentChoice.method.id : undefined,
        maskedAccount:
          paymentChoice.kind === 'LINKED' ? paymentChoice.method.maskedAccount : undefined,
        accountHolder:
          paymentChoice.kind === 'LINKED' ? paymentChoice.method.accountHolder : undefined,
        idempotencyKey,
      });
    } catch (err) {
      if (err instanceof BookingApiError && err.statusCode === 401) {
        Alert.alert('Phiên đăng nhập hết hạn', 'Vui lòng đăng nhập lại để đặt phòng.', [
          { text: 'Đăng nhập', onPress: () => void logout() },
        ]);
        return;
      }
      if (err instanceof BookingApiError && err.statusCode === 409) {
        if (effectiveBookingType === 'HOURLY' && selectedRoom) {
          void fetchBookedSlots(selectedRoom.id, checkIn);
        }
      }
      const message =
        err instanceof Error ? err.message : 'Không thể đặt phòng, vui lòng thử lại.';
      Alert.alert('Đặt phòng không thành công', message);
    }
  };

  if (loadingHotel) {
    return <Loading message="Đang tải thông tin phòng..." />;
  }

  if (!hotel) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Header title="Book Room" onBack={() => navigation.goBack()} />
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>Không tìm thấy thông tin khách sạn.</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.headerWrap}>
        <Header title="Book Room" onBack={() => navigation.goBack()} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hotel Summary Card */}
        <View style={styles.hotelSummaryCard}>
          {hotel.thumbnailUrl ? (
            <Image source={{ uri: hotel.thumbnailUrl }} style={styles.hotelThumb} />
          ) : (
            <View style={[styles.hotelThumb, styles.placeholderBg]} />
          )}
          <View style={styles.hotelSummaryInfo}>
            <Text style={styles.hotelName} numberOfLines={2}>
              {hotel.name}
            </Text>
            <View style={styles.hotelMetaRow}>
              <Ionicons name="star" size={13} color={COLORS.star} />
              <Text style={styles.hotelRating}>{hotel.rating.toFixed(1)}</Text>
              <Text style={styles.hotelCity} numberOfLines={1}>
                • {hotel.city}
              </Text>
            </View>
          </View>
        </View>

        {/* Select Room Type */}
        <Text style={styles.sectionTitle}>Select Room Type</Text>
        <View style={styles.roomList}>
          {hotel.rooms.map((room) => {
            const isSelected = selectedRoom?.id === room.id;
            const roomImg = room.images[0]?.imageUrl ?? hotel.thumbnailUrl;

            return (
              <TouchableOpacity
                key={room.id}
                activeOpacity={0.85}
                style={[styles.roomCard, isSelected && styles.roomCardSelected]}
                onPress={() => handleSelectRoom(room)}
              >
                {roomImg ? (
                  <Image source={{ uri: roomImg }} style={styles.roomThumb} />
                ) : (
                  <View style={[styles.roomThumb, styles.placeholderBg]} />
                )}

                <View style={styles.roomInfo}>
                  <View style={styles.roomTopRow}>
                    <Text style={styles.roomType} numberOfLines={1}>
                      {room.roomType}
                    </Text>
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={isSelected ? COLORS.primary : COLORS.placeholder}
                    />
                  </View>

                  <Text style={styles.roomMeta}>
                    {room.capacity} guests • {room.quantity} available
                  </Text>

                  <Text style={styles.roomPrice}>
                    {formatCurrency(room.price)}
                    <Text style={styles.perNight}> / night</Text>
                  </Text>
                  {room.supportsHourly && room.hourlyPrice ? (
                    <Text style={styles.roomHourlyInline}>
                      Theo giờ: {formatCurrency(room.hourlyPrice)} / giờ
                    </Text>
                  ) : null}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Booking Mode Segmented Control (when room supports hourly) */}
        {canBookHourly ? (
          <View style={styles.segmentedContainer}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.segmentItem,
                effectiveBookingType === 'OVERNIGHT' && styles.segmentItemActive,
              ]}
              onPress={() => setBookingType('OVERNIGHT')}
            >
              <Ionicons
                name="moon-outline"
                size={15}
                color={effectiveBookingType === 'OVERNIGHT' ? COLORS.white : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  effectiveBookingType === 'OVERNIGHT' && styles.segmentLabelActive,
                ]}
              >
                Đặt theo đêm
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.segmentItem,
                effectiveBookingType === 'HOURLY' && styles.segmentItemActive,
              ]}
              onPress={() => setBookingType('HOURLY')}
            >
              <Ionicons
                name="time-outline"
                size={15}
                color={effectiveBookingType === 'HOURLY' ? COLORS.white : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.segmentLabel,
                  effectiveBookingType === 'HOURLY' && styles.segmentLabelActive,
                ]}
              >
                Đặt theo giờ
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {effectiveBookingType === 'HOURLY' ? (
          /* Hourly Date + Time Slot + Duration Selector */
          <View style={styles.hourlySection}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Chọn ngày & khung giờ</Text>
              <View style={styles.nightsBadge}>
                <Text style={styles.nightsBadgeText}>{durationHours} giờ</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.singleDateBox}
              onPress={() => openDatePicker('checkIn')}
            >
              <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
              <View style={styles.dateTextCol}>
                <Text style={styles.dateLabel}>Ngày nhận phòng</Text>
                <Text style={styles.dateValue}>{formatShortDate(checkIn)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.placeholder} />
            </TouchableOpacity>

            <View style={styles.subLabelRow}>
              <Text style={styles.subLabel}>Giờ nhận phòng</Text>
              {loadingSlots ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : null}
            </View>
            <View style={styles.timeSlotsGrid}>
              {slotStatuses.map(({ slot, isPast, isBooked, disabled }) => {
                const isSelected = !disabled && startTime === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    activeOpacity={0.8}
                    disabled={disabled}
                    style={[
                      styles.timeChip,
                      isSelected && styles.timeChipActive,
                      disabled && styles.timeChipDisabled,
                    ]}
                    onPress={() => setStartTime(slot)}
                  >
                    <Text
                      style={[
                        styles.timeChipText,
                        isSelected && styles.timeChipTextActive,
                        disabled && styles.timeChipTextDisabled,
                      ]}
                    >
                      {slot}
                    </Text>
                    {isBooked ? (
                      <Text style={styles.slotBookedTag}>Đã đặt</Text>
                    ) : isPast ? (
                      <Text style={styles.slotPastTag}>Đã qua</Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {!loadingSlots && !hasAnyAvailableSlot ? (
              <View style={styles.noSlotsBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.error} />
                <Text style={styles.noSlotsText}>
                  Tất cả khung giờ ngày này đã kín hoặc đã qua. Vui lòng chọn ngày khác.
                </Text>
              </View>
            ) : null}

            <Text style={styles.subLabel}>Thời lượng thuê</Text>
            <View style={styles.durationRow}>
              {durationStatuses.map(({ hr, isBooked, disabled }) => {
                const isSelected = !disabled && durationHours === hr;
                return (
                  <TouchableOpacity
                    key={hr}
                    activeOpacity={0.8}
                    disabled={disabled}
                    style={[
                      styles.durationChip,
                      isSelected && styles.durationChipActive,
                      disabled && styles.timeChipDisabled,
                    ]}
                    onPress={() => setDurationHours(hr)}
                  >
                    <Text
                      style={[
                        styles.durationChipText,
                        isSelected && styles.durationChipTextActive,
                        disabled && styles.timeChipTextDisabled,
                      ]}
                    >
                      {hr} giờ
                    </Text>
                    {isBooked ? <Text style={styles.slotBookedTag}>Đã đặt</Text> : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {startTime && hasAnyAvailableSlot ? (
              <View style={styles.hourlyPreviewCard}>
                <Ionicons name="time-outline" size={18} color={COLORS.primary} />
                <View style={styles.hourlyPreviewBody}>
                  <Text style={styles.hourlyPreviewTitle}>
                    Nhận phòng {startTime} → Trả dự kiến {expectedCheckoutSlot.time}
                    {expectedCheckoutSlot.nextDay ? ' (+1 ngày)' : ''}
                  </Text>
                  <Text style={styles.hourlyPreviewSub}>
                    {formatCurrency(selectedRoom?.hourlyPrice ?? 0)} × {durationHours} giờ ={' '}
                    {formatCurrency(totalPrice)}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        ) : (
          /* Standard Overnight Select Dates */
          <>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Select Dates</Text>
              <View style={styles.nightsBadge}>
                <Text style={styles.nightsBadgeText}>
                  {nights} {nights > 1 ? 'nights' : 'night'}
                </Text>
              </View>
            </View>

            <View style={styles.datesRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.dateBox}
                onPress={() => openDatePicker('checkIn')}
              >
                <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
                <View style={styles.dateTextCol}>
                  <Text style={styles.dateLabel}>Check-in</Text>
                  <Text style={styles.dateValue}>{formatShortDate(checkIn)}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.dateBox}
                onPress={() => openDatePicker('checkOut')}
              >
                <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
                <View style={styles.dateTextCol}>
                  <Text style={styles.dateLabel}>Check-out</Text>
                  <Text style={styles.dateValue}>{formatShortDate(checkOut)}</Text>
                </View>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Guests Stepper */}
        <View style={styles.guestsCard}>
          <View style={styles.guestsLeft}>
            <Ionicons name="people-outline" size={20} color={COLORS.primary} />
            <View>
              <Text style={styles.guestsTitle}>Guests</Text>
              <Text style={styles.guestsSub}>
                Max {selectedRoom?.capacity ?? 2} guests for this room
              </Text>
            </View>
          </View>

          <View style={styles.stepper}>
            <TouchableOpacity
              style={[styles.stepBtn, guests <= 1 && styles.stepBtnDisabled]}
              disabled={guests <= 1}
              onPress={() => setGuests((g) => Math.max(1, g - 1))}
            >
              <Ionicons name="remove" size={16} color={COLORS.primary} />
            </TouchableOpacity>
            <Text style={styles.stepValue}>{guests}</Text>
            <TouchableOpacity
              style={[
                styles.stepBtn,
                guests >= (selectedRoom?.capacity ?? 2) && styles.stepBtnDisabled,
              ]}
              disabled={guests >= (selectedRoom?.capacity ?? 2)}
              onPress={() =>
                setGuests((g) => Math.min(selectedRoom?.capacity ?? 2, g + 1))
              }
            >
              <Ionicons name="add" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Payment Method Selector */}
        <View style={styles.paymentHeaderRow}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('AddPaymentMethod')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.linkNewText}>+ Link Bank / Wallet</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.paymentList}>
          {/* Linked Banks & E-Wallets (1-Touch OTP) */}
          {linkedMethods.map((method) => {
            const isSelected =
              paymentChoice.kind === 'LINKED' && paymentChoice.method.id === method.id;
            return (
              <TouchableOpacity
                key={`linked-${method.id}`}
                activeOpacity={0.85}
                style={[styles.paymentCard, isSelected && styles.paymentCardSelected]}
                onPress={() => setPaymentChoice({ kind: 'LINKED', method })}
              >
                <View style={styles.paymentIconBox}>
                  <Ionicons
                    name={method.type === 'BANK' ? 'business-outline' : 'wallet-outline'}
                    size={20}
                    color={COLORS.primary}
                  />
                </View>
                <View style={styles.paymentInfo}>
                  <View style={styles.paymentTitleRow}>
                    <Text style={styles.paymentTitle} numberOfLines={1}>
                      {method.providerName} · {method.maskedAccount}
                    </Text>
                    {method.isDefault ? (
                      <View style={styles.miniDefaultBadge}>
                        <Text style={styles.miniDefaultText}>Default</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.paymentSubtitle} numberOfLines={1}>
                    {method.accountHolder} · Thanh toán 1 chạm kèm OTP
                  </Text>
                </View>
                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={isSelected ? COLORS.primary : COLORS.placeholder}
                />
              </TouchableOpacity>
            );
          })}

          {/* QR Gateway Options */}
          {GATEWAY_OPTIONS.map((option) => {
            const isSelected =
              paymentChoice.kind === 'GATEWAY' && paymentChoice.provider === option.id;
            return (
              <TouchableOpacity
                key={option.id}
                activeOpacity={0.85}
                style={[styles.paymentCard, isSelected && styles.paymentCardSelected]}
                onPress={() =>
                  setPaymentChoice({
                    kind: 'GATEWAY',
                    provider: option.id,
                    label: option.title,
                  })
                }
              >
                <View style={styles.paymentIconBox}>
                  <Ionicons name={option.icon} size={20} color={COLORS.primary} />
                </View>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentTitle}>{option.title}</Text>
                  <Text style={styles.paymentSubtitle} numberOfLines={1}>
                    {option.subtitle}
                  </Text>
                </View>
                <Ionicons
                  name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                  size={22}
                  color={isSelected ? COLORS.primary : COLORS.placeholder}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Fixed Sticky Bottom Bar */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.totalLabel}>Total Price</Text>
          <Text style={styles.totalPrice}>{formatCurrency(totalPrice)}</Text>
        </View>
        <Button
          title="Continue"
          onPress={handleContinue}
          loading={isSubmitting}
          disabled={effectiveBookingType === 'HOURLY' && (!startTime || !hasAnyAvailableSlot)}
          style={styles.continueBtn}
        />
      </View>

      {/* Interactive Calendar Date Picker Modal */}
      <Modal
        visible={pickerTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.calendarSheet}>
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarTitle}>
                {pickerTarget === 'checkIn' ? 'Select Check-in Date' : 'Select Check-out Date'}
              </Text>
              <TouchableOpacity onPress={() => setPickerTarget(null)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.monthNav}>
              <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.monthNavBtn}>
                <Ionicons name="chevron-back" size={20} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.monthTitle}>{monthLabel}</Text>
              <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.monthNavBtn}>
                <Ionicons name="chevron-forward" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((day) => (
                <Text key={day} style={styles.weekLabel}>
                  {day}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {monthCells.map((iso, idx) => {
                if (!iso) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }

                const minAllowed = pickerTarget === 'checkOut' ? addDaysToIso(checkIn, 1) : todayIso;
                const isDisabled = iso < minAllowed;
                const isSelected =
                  (pickerTarget === 'checkIn' && iso === checkIn) ||
                  (pickerTarget === 'checkOut' && iso === checkOut);
                const isInRange = iso > checkIn && iso < checkOut;

                return (
                  <TouchableOpacity
                    key={iso}
                    disabled={isDisabled}
                    onPress={() => handleSelectDate(iso)}
                    style={[
                      styles.dayCell,
                      isInRange && styles.dayCellInRange,
                      isSelected && styles.dayCellSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isDisabled && styles.dayTextDisabled,
                        isSelected && styles.dayTextSelected,
                      ]}
                    >
                      {Number(iso.slice(8, 10))}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  headerWrap: {
    paddingHorizontal: SPACING.lg,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  hotelSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
    ...SHADOWS.subtle,
  },
  hotelThumb: {
    width: 68,
    height: 58,
    borderRadius: BORDER_RADIUS.md,
  },
  placeholderBg: {
    backgroundColor: COLORS.secondary,
  },
  hotelSummaryInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  hotelName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  hotelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  hotelRating: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.text,
  },
  hotelCity: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  nightsBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.md,
  },
  nightsBadgeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  roomList: {
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  roomCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.subtle,
  },
  roomCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  roomThumb: {
    width: 76,
    height: 74,
    borderRadius: BORDER_RADIUS.md,
  },
  roomInfo: {
    flex: 1,
    marginLeft: SPACING.md,
    justifyContent: 'space-between',
  },
  roomTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  roomType: {
    ...TYPOGRAPHY.h3,
    flex: 1,
    color: COLORS.text,
  },
  roomMeta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  roomPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  perNight: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  roomHourlyInline: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.sm + 2,
  },
  segmentItemActive: {
    backgroundColor: COLORS.primary,
  },
  segmentLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segmentLabelActive: {
    color: COLORS.white,
  },
  hourlySection: {
    marginBottom: SPACING.md,
  },
  singleDateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm + 2,
    marginBottom: SPACING.md,
    ...SHADOWS.subtle,
  },
  subLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  subLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  timeChip: {
    width: '22.8%',
    minHeight: 46,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  timeChipDisabled: {
    backgroundColor: '#EEF2F7',
    borderColor: COLORS.border,
    opacity: 0.65,
  },
  timeChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  timeChipTextActive: {
    color: COLORS.white,
  },
  timeChipTextDisabled: {
    color: COLORS.placeholder,
  },
  slotBookedTag: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.error,
    marginTop: 2,
  },
  slotPastTag: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.placeholder,
    marginTop: 2,
  },
  noSlotsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEC',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  noSlotsText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    flex: 1,
    fontWeight: '600',
  },
  durationRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  durationChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  durationChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  durationChipTextActive: {
    color: COLORS.white,
  },
  hourlyPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  hourlyPreviewBody: {
    flex: 1,
  },
  hourlyPreviewTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.primary,
  },
  hourlyPreviewSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  datesRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  dateBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm + 2,
    ...SHADOWS.subtle,
  },
  dateTextCol: {
    flex: 1,
  },
  dateLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  dateValue: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  guestsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    ...SHADOWS.subtle,
  },
  guestsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  guestsTitle: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.text,
  },
  guestsSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepValue: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    minWidth: 18,
    textAlign: 'center',
  },
  paymentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xl,
  },
  linkNewText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  paymentList: {
    gap: SPACING.sm + 2,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
    ...SHADOWS.subtle,
  },
  paymentCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  paymentIconBox: {
    width: 42,
    height: 42,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paymentTitle: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '600',
    color: COLORS.text,
    flexShrink: 1,
  },
  miniDefaultBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  miniDefaultText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  paymentSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  totalLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
  },
  continueBtn: {
    minWidth: 150,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.45)',
    justifyContent: 'flex-end',
  },
  calendarSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.sheet,
    borderTopRightRadius: BORDER_RADIUS.sheet,
    padding: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  calendarTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  monthNavBtn: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  weekLabel: {
    width: '14.28%',
    textAlign: 'center',
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BORDER_RADIUS.md,
  },
  dayCellInRange: {
    backgroundColor: COLORS.secondary,
    borderRadius: 0,
  },
  dayCellSelected: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
  },
  dayText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.text,
  },
  dayTextDisabled: {
    color: COLORS.border,
  },
  dayTextSelected: {
    color: COLORS.white,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
});
