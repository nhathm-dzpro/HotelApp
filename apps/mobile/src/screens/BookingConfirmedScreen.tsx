import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Button } from '../components/Button';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingConfirmed'>;

export function BookingConfirmedScreen({ route, navigation }: Props) {
  const { bookingId, hotelName, checkIn, checkOut, totalPrice } = route.params;

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.badgeCircle}>
        <Ionicons name="checkmark" size={38} color={COLORS.white} />
      </View>

      <Text style={styles.title}>Booking Confirmed!</Text>
      <Text style={styles.subtitle}>Your booking has been successfully placed.</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.cardHeading}>Booking Details</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Booking ID</Text>
          <Text style={styles.value}>#HB{bookingId}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Hotel</Text>
          <Text style={styles.value} numberOfLines={1}>
            {hotelName}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Check-in</Text>
          <Text style={styles.value}>{formatDate(checkIn)}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Check-out</Text>
          <Text style={styles.value}>{formatDate(checkOut)}</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.row}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalValue}>{formatCurrency(totalPrice)}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Button
          title="View My Bookings"
          onPress={() => navigation.navigate('MainTabs', { screen: 'MyBookings' })}
        />
        <Button
          title="Back to Home"
          variant="ghost"
          onPress={() => navigation.navigate('MainTabs', { screen: 'Home' })}
          style={styles.ghostBtn}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeCircle: {
    width: 72,
    height: 72,
    borderRadius: RADII.pill,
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
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.xxl,
    ...SHADOWS.card,
  },
  cardHeading: {
    ...TYPOGRAPHY.h3,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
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
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  totalLabel: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.text,
  },
  totalValue: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
  },
  actions: {
    width: '100%',
  },
  ghostBtn: {
    marginTop: SPACING.sm,
  },
});
