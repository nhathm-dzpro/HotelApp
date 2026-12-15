import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { BookingStatus } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Button } from '../components/Button';
import { paymentService } from '../services/payment.service';
import { BORDER_RADIUS, COLORS, SPACING, TYPOGRAPHY } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDateTimeShort, formatShortDate } from '../utils/formatDate';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingConfirmed'>;

export function BookingConfirmedScreen({ route, navigation }: Props) {
  const {
    bookingId,
    bookingCode,
    hotelName,
    bookingType,
    durationHours,
    checkIn,
    checkOut,
    totalPrice,
    paymentLabel,
    pendingApproval,
  } = route.params;

  const [liveBookingStatus, setLiveBookingStatus] = useState<BookingStatus>(
    pendingApproval ? 'pending' : 'confirmed',
  );
  const [livePaymentStatus, setLivePaymentStatus] = useState<string>('PAID');
  const [refreshing, setRefreshing] = useState(false);

  const loadLatestStatus = useCallback(async () => {
    try {
      const res = await paymentService.getBookingPaymentStatus(bookingId);
      setLiveBookingStatus(res.bookingStatus);
      if (res.paymentStatus) {
        setLivePaymentStatus(res.paymentStatus);
      }
    } catch {
      // Keep last known status if offline
    } finally {
      setRefreshing(false);
    }
  }, [bookingId]);

  useFocusEffect(
    useCallback(() => {
      void loadLatestStatus();
    }, [loadLatestStatus]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    void loadLatestStatus();
  };

  const paidViaLabel = `Paid via ${paymentLabel || 'VietQR'}`;
  const isHourly = bookingType === 'HOURLY';
  const isPendingApproval = liveBookingStatus === 'pending';
  const isPaid = livePaymentStatus === 'PAID' || livePaymentStatus === 'SUCCEEDED';

  return (
    <ScreenWrapper style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.badgeCircle}>
          <Ionicons name="checkmark" size={42} color={COLORS.white} />
        </View>

        <Text style={styles.title}>
          {isPendingApproval ? 'Chuyển tiền thành công!' : 'Đặt phòng đã xác nhận!'}
        </Text>
        <Text style={styles.subtitle}>
          {isPendingApproval
            ? 'Đã nhận thanh toán. Đơn của bạn đang chờ khách sạn duyệt phòng.'
            : 'Khách sạn đã duyệt đơn đặt phòng của bạn.'}
        </Text>

        <View style={styles.summaryCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardHeading}>Booking Details</Text>
            <View style={[styles.paidBadge, isPendingApproval && styles.pendingBadge]}>
              <Ionicons
                name={isPendingApproval ? 'time-outline' : 'checkmark-circle'}
                size={13}
                color={isPendingApproval ? '#B45309' : COLORS.success}
              />
              <Text
                style={[styles.paidBadgeText, isPendingApproval && styles.pendingBadgeText]}
                numberOfLines={1}
              >
                {isPendingApproval
                  ? isPaid
                    ? 'Đã thanh toán · Chờ duyệt'
                    : 'Chờ duyệt'
                  : 'Đã xác nhận'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Booking ID</Text>
            <Text style={styles.value}>{bookingCode}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Hotel</Text>
            <Text style={styles.value} numberOfLines={1}>
              {hotelName}
            </Text>
          </View>

          {isHourly ? (
            <View style={styles.row}>
              <Text style={styles.label}>Loại đặt phòng</Text>
              <Text style={styles.value}>Theo giờ ({durationHours ?? 1} giờ)</Text>
            </View>
          ) : null}

          <View style={styles.row}>
            <Text style={styles.label}>Check-in</Text>
            <Text style={styles.value}>
              {isHourly ? formatDateTimeShort(checkIn) : formatShortDate(checkIn)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Check-out</Text>
            <Text style={styles.value}>
              {isHourly ? formatDateTimeShort(checkOut) : formatShortDate(checkOut)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Payment</Text>
            <Text style={styles.paidValue} numberOfLines={1}>
              {paidViaLabel}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rowLast}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>{formatCurrency(totalPrice)}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Button
            title="View My Bookings"
            onPress={() => navigation.navigate('MainTabs', { screen: 'MyBookings' })}
          />
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
            style={styles.backHomeBtn}
          >
            <Text style={styles.backHomeText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 0,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.xxl,
  },
  badgeCircle: {
    width: 78,
    height: 78,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.bodySmall,
    marginTop: SPACING.xs,
    marginBottom: SPACING.xxl,
    textAlign: 'center',
  },
  summaryCard: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    marginBottom: SPACING.xxl,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  cardHeading: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F7EF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  pendingBadge: {
    backgroundColor: '#FEF3C7',
  },
  paidBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
  },
  pendingBadgeText: {
    color: '#B45309',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm + 4,
    gap: SPACING.md,
  },
  rowLast: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  label: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  value: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  paidValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.success,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm + 2,
  },
  totalLabel: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '600',
    color: COLORS.text,
  },
  totalValue: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  actions: {
    width: '100%',
  },
  backHomeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md + 2,
  },
  backHomeText: {
    ...TYPOGRAPHY.button,
    color: COLORS.primary,
  },
});
