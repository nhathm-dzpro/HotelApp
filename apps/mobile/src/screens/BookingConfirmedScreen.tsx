import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Button } from '../components/Button';
import { BORDER_RADIUS, COLORS, SPACING, TYPOGRAPHY } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDateTimeShort, formatShortDate } from '../utils/formatDate';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingConfirmed'>;

export function BookingConfirmedScreen({ route, navigation }: Props) {
  const {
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
  const paidViaLabel = `Paid via ${paymentLabel || 'VietQR'}`;
  const isHourly = bookingType === 'HOURLY';

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.badgeCircle}>
        <Ionicons name="checkmark" size={42} color={COLORS.white} />
      </View>

      <Text style={styles.title}>
        {pendingApproval ? 'Chuyển tiền thành công!' : 'Booking Confirmed!'}
      </Text>
      <Text style={styles.subtitle}>
        {pendingApproval
          ? 'Đã nhận thanh toán. Đơn của bạn đang chờ khách sạn duyệt phòng.'
          : 'Your booking has been successfully placed.'}
      </Text>

      <View style={styles.summaryCard}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardHeading}>Booking Details</Text>
          <View style={styles.paidBadge}>
            <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
            <Text style={styles.paidBadgeText} numberOfLines={1}>
              {pendingApproval ? 'Đã thanh toán · Chờ duyệt' : 'Paid'}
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
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xxl,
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
  paidBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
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
