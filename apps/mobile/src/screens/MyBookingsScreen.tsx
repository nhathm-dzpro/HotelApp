import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { BOOKING_STATUS, BookingResponse } from '@hotel-booking/shared';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { ReviewModal } from '../components/ReviewModal';
import { useBookingStore } from '../store/bookingStore';
import { formatCurrency } from '../utils/formatCurrency';
import {
  formatBookingDateRange,
  formatDateTimeShort,
  formatShortDate,
} from '../utils/formatDate';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type BookingFilterTab = 'ALL' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED';

const TABS: { key: BookingFilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'UPCOMING', label: 'Upcoming' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

function getStatusBadge(status: BookingResponse['status']) {
  if (status === BOOKING_STATUS.CONFIRMED) {
    return {
      label: 'Đã xác nhận',
      bg: '#E8F7EF',
      text: COLORS.success,
      icon: 'checkmark-circle-outline' as const,
    };
  }
  if (status === BOOKING_STATUS.PENDING) {
    return {
      label: 'Chờ duyệt',
      bg: '#FEF3C7',
      text: '#B45309',
      icon: 'time-outline' as const,
    };
  }
  if (status === BOOKING_STATUS.COMPLETED) {
    return {
      label: 'Hoàn thành',
      bg: COLORS.secondary,
      text: COLORS.primary,
      icon: 'checkmark-done-outline' as const,
    };
  }
  return {
    label: 'Đã hủy',
    bg: '#FDECEC',
    text: COLORS.error,
    icon: 'close-circle-outline' as const,
  };
}

function getPaymentBadge(paymentStatus?: string | null) {
  const normalized = paymentStatus?.toUpperCase();
  if (normalized === 'SUCCEEDED' || normalized === 'PAID') {
    return {
      label: 'Đã thanh toán',
      bg: '#E8F7EF',
      text: COLORS.success,
    };
  }
  if (normalized === 'CANCELLED') {
    return {
      label: 'Đã hủy TT',
      bg: '#F1F5F9',
      text: COLORS.textSecondary,
    };
  }
  if (normalized === 'FAILED') {
    return {
      label: 'TT thất bại',
      bg: '#FDECEC',
      text: COLORS.error,
    };
  }
  return {
    label: 'Chờ thanh toán',
    bg: '#FEF3C7',
    text: '#B45309',
  };
}

export function MyBookingsScreen() {
  const {
    bookings,
    isLoading,
    isSubmittingReview,
    fetchBookings,
    cancelBooking,
    submitReview,
  } = useBookingStore();

  const [activeTab, setActiveTab] = useState<BookingFilterTab>('UPCOMING');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<BookingResponse | null>(null);

  const selectedBooking = useMemo(
    () => (selectedBookingId !== null ? bookings.find((b) => b.id === selectedBookingId) ?? null : null),
    [bookings, selectedBookingId],
  );

  const loadBookings = useCallback(async () => {
    try {
      await fetchBookings();
    } catch {
      // Ignore silent refresh error
    } finally {
      setRefreshing(false);
    }
  }, [fetchBookings]);

  useFocusEffect(
    useCallback(() => {
      void loadBookings();
    }, [loadBookings]),
  );

  const filteredBookings = useMemo(() => {
    if (activeTab === 'ALL') return bookings;
    if (activeTab === 'UPCOMING') {
      return bookings.filter(
        (b) => b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.PENDING,
      );
    }
    if (activeTab === 'COMPLETED') {
      return bookings.filter((b) => b.status === BOOKING_STATUS.COMPLETED);
    }
    return bookings.filter((b) => b.status === BOOKING_STATUS.CANCELLED);
  }, [bookings, activeTab]);

  const handleRefresh = () => {
    setRefreshing(true);
    void loadBookings();
  };

  const handleCancelBooking = (booking: BookingResponse) => {
    Alert.alert(
      'Cancel Booking',
      `Bạn có chắc chắn muốn hủy đơn ${booking.bookingCode} tại ${booking.hotelName || 'khách sạn này'}?`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Hủy đặt phòng',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              const updated = await cancelBooking(booking.id);
              setSelectedBookingId(updated.id);
              Alert.alert('Đã hủy', 'Đơn đặt phòng của bạn đã được hủy thành công.');
            } catch (err) {
              Alert.alert(
                'Lỗi',
                err instanceof Error ? err.message : 'Không thể hủy đơn đặt phòng.',
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  const handleOpenReview = (booking: BookingResponse) => {
    setSelectedBookingId(null);
    setReviewTarget(booking);
  };

  const handleSubmitReview = async (rating: number, comment: string) => {
    if (!reviewTarget || !reviewTarget.hotelId) return;
    try {
      await submitReview({
        bookingId: reviewTarget.id,
        hotelId: reviewTarget.hotelId,
        rating,
        comment,
      });
      setReviewTarget(null);
      Alert.alert('Cảm ơn bạn!', 'Đánh giá của bạn đã được ghi nhận.');
    } catch (err) {
      Alert.alert('Lỗi gửi đánh giá', err instanceof Error ? err.message : 'Vui lòng thử lại.');
    }
  };

  if (isLoading && bookings.length === 0) {
    return <Loading message="Đang tải đơn đặt phòng..." />;
  }

  return (
    <ScreenWrapper>
      <Header title="My Bookings" />

      {/* 4 Status Tabs */}
      <View style={styles.tabsRow}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.75}
              style={[styles.tabBtn, isActive && styles.tabBtnActive]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filteredBookings}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => {
          const badge = getStatusBadge(item.status);
          const payBadge = getPaymentBadge(item.payment?.status);
          const thumb = item.coverImage ?? item.hotelThumbnail;

          return (
            <View style={styles.card}>
              <View style={styles.cardMainRow}>
                {thumb ? (
                  <Image source={{ uri: thumb }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, styles.thumbPlaceholder]}>
                    <Ionicons name="business-outline" size={26} color={COLORS.placeholder} />
                  </View>
                )}

                <View style={styles.cardBody}>
                  <View style={styles.badgesRow}>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Ionicons name={badge.icon} size={12} color={badge.text} />
                      <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: payBadge.bg }]}>
                      <Text style={[styles.badgeText, { color: payBadge.text }]}>
                        {payBadge.label}
                      </Text>
                    </View>
                    {item.bookingType === 'HOURLY' ? (
                      <View style={styles.hourlyBadge}>
                        <Ionicons name="time-outline" size={11} color={COLORS.primary} />
                        <Text style={styles.hourlyBadgeText}>
                          Theo giờ ({item.durationHours ?? 1} giờ)
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.hotelName} numberOfLines={2}>
                    {item.hotelName || `Hotel #${item.hotelId ?? item.id}`}
                  </Text>

                  <Text style={styles.metaText} numberOfLines={1}>
                    {formatBookingDateRange(item.checkIn, item.checkOut, item.bookingType)} •{' '}
                    {item.guests} guests
                  </Text>

                  <Text style={styles.price}>{formatCurrency(item.totalPrice)}</Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.bookingCodeText}>{item.bookingCode}</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => {
                    setSelectedBookingId(item.id);
                    void loadBookings();
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.viewDetailsLink}>View Details</Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="calendar-outline" size={40} color={COLORS.placeholder} />
            <Text style={styles.emptyTitle}>Chưa có đơn đặt phòng</Text>
            <Text style={styles.emptySubtitle}>
              Không có đơn đặt phòng nào ở mục {TABS.find((t) => t.key === activeTab)?.label}.
            </Text>
          </View>
        }
      />

      {/* Booking Details Bottom-Sheet Modal */}
      <Modal
        visible={selectedBooking !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedBookingId(null)}
      >
        <View style={styles.modalBackdrop}>
          {selectedBooking ? (
            <View style={styles.detailSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Booking Details</Text>
                <TouchableOpacity onPress={() => setSelectedBookingId(null)}>
                  <Ionicons name="close" size={22} color={COLORS.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.detailBox}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Booking ID</Text>
                  <Text style={styles.detailValue}>{selectedBooking.bookingCode}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Trạng thái đơn</Text>
                  <Text style={[styles.detailValue, { color: getStatusBadge(selectedBooking.status).text }]}>
                    {getStatusBadge(selectedBooking.status).label}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Thanh toán</Text>
                  <Text
                    style={[
                      styles.detailValue,
                      { color: getPaymentBadge(selectedBooking.payment?.status).text },
                    ]}
                  >
                    {getPaymentBadge(selectedBooking.payment?.status).label}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Hotel</Text>
                  <Text style={styles.detailValue} numberOfLines={1}>
                    {selectedBooking.hotelName || '—'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Room Type</Text>
                  <Text style={styles.detailValue}>{selectedBooking.roomType || '—'}</Text>
                </View>
                {selectedBooking.bookingType === 'HOURLY' ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Loại đặt phòng</Text>
                    <View style={styles.hourlyBadge}>
                      <Ionicons name="time-outline" size={11} color={COLORS.primary} />
                      <Text style={styles.hourlyBadgeText}>
                        Theo giờ ({selectedBooking.durationHours ?? 1} giờ)
                      </Text>
                    </View>
                  </View>
                ) : null}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Check-in</Text>
                  <Text style={styles.detailValue}>
                    {selectedBooking.bookingType === 'HOURLY'
                      ? formatDateTimeShort(selectedBooking.checkIn)
                      : formatShortDate(selectedBooking.checkIn)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Check-out</Text>
                  <Text style={styles.detailValue}>
                    {selectedBooking.bookingType === 'HOURLY'
                      ? formatDateTimeShort(selectedBooking.checkOut)
                      : formatShortDate(selectedBooking.checkOut)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Guests</Text>
                  <Text style={styles.detailValue}>{selectedBooking.guests} guests</Text>
                </View>
                <View style={styles.detailDivider} />
                <View style={styles.detailRowLast}>
                  <Text style={styles.detailTotalLabel}>Total Amount</Text>
                  <Text style={styles.detailTotalValue}>
                    {formatCurrency(selectedBooking.totalPrice)}
                  </Text>
                </View>
              </View>

              {(selectedBooking.status === BOOKING_STATUS.CONFIRMED ||
                selectedBooking.status === BOOKING_STATUS.PENDING) ? (
                <Button
                  title="Cancel Booking"
                  variant="danger"
                  loading={cancelling}
                  onPress={() => handleCancelBooking(selectedBooking)}
                />
              ) : null}

              {selectedBooking.status === BOOKING_STATUS.COMPLETED &&
              !selectedBooking.hasReview ? (
                <Button
                  title="Write a Review"
                  onPress={() => handleOpenReview(selectedBooking)}
                />
              ) : null}

              {selectedBooking.status === BOOKING_STATUS.COMPLETED &&
              selectedBooking.hasReview ? (
                <View style={styles.reviewedNotice}>
                  <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
                  <Text style={styles.reviewedNoticeText}>
                    Bạn đã gửi đánh giá cho kỳ nghỉ này
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Write Review Modal */}
      <ReviewModal
        visible={reviewTarget !== null}
        hotelName={reviewTarget?.hotelName || ''}
        loading={isSubmittingReview}
        onClose={() => setReviewTarget(null)}
        onSubmit={handleSubmitReview}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabBtnActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.placeholder,
  },
  tabTextActive: {
    color: COLORS.primary,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: SPACING.xxl,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  cardMainRow: {
    flexDirection: 'row',
  },
  thumb: {
    width: 92,
    height: 92,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.secondary,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    marginLeft: SPACING.md,
    justifyContent: 'space-between',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  hourlyBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  hourlyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  hotelName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  price: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm + 2,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bookingCodeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  viewDetailsLink: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.accent,
    fontWeight: '700',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl + 16,
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.45)',
    justifyContent: 'flex-end',
  },
  detailSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.sheet,
    borderTopRightRadius: BORDER_RADIUS.sheet,
    padding: SPACING.xxl,
    paddingBottom: SPACING.xxxl,
    ...SHADOWS.card,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  detailBox: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xl,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
    gap: SPACING.md,
  },
  detailRowLast: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  detailLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  detailValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  detailDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  detailTotalLabel: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '600',
    color: COLORS.text,
  },
  detailTotalValue: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  reviewedNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: '#E8F7EF',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  reviewedNoticeText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.success,
    fontWeight: '600',
  },
});
