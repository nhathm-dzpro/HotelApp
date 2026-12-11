import React, { useEffect } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { BOOKING_STATUS, BOOKING_STATUS_LABELS } from '@hotel-booking/shared';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { useBookingStore } from '../store/bookingStore';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';
import { COLORS } from '../constants/colors';

export function MyBookingsScreen() {
  const { bookings, isLoading, fetchBookings, cancelBooking } = useBookingStore();

  useEffect(() => {
    fetchBookings().catch(() => {});
  }, [fetchBookings]);

  const handleCancel = (id: number) => {
    Alert.alert('Hủy đặt phòng', 'Bạn có chắc chắn muốn hủy đơn này?', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Hủy đơn',
        style: 'destructive',
        onPress: () => cancelBooking(id).catch(() => Alert.alert('Lỗi', 'Không thể hủy đơn')),
      },
    ]);
  };

  if (isLoading && bookings.length === 0) {
    return <Loading message="Đang tải đơn đặt phòng..." />;
  }

  return (
    <ScreenWrapper>
      <Text style={styles.heading}>Đặt phòng của tôi</Text>
      <FlatList
        data={bookings}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.hotelName}>{item.hotelName || `Khách sạn #${item.hotelId}`}</Text>
            <Text style={styles.meta}>{item.roomName || `Phòng #${item.roomId}`}</Text>
            <Text style={styles.meta}>
              {formatDate(item.checkInDate)} → {formatDate(item.checkOutDate)} • {item.guests} khách
            </Text>
            <Text style={styles.price}>{formatCurrency(item.totalPrice)}</Text>
            <Text style={styles.status}>Trạng thái: {BOOKING_STATUS_LABELS[item.status]}</Text>
            {item.status !== BOOKING_STATUS.CANCELLED && item.status !== BOOKING_STATUS.COMPLETED ? (
              <Button
                title="Hủy đặt phòng"
                variant="danger"
                onPress={() => handleCancel(item.id)}
                style={styles.cancelBtn}
              />
            ) : null}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Bạn chưa có đơn đặt phòng nào.</Text>}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginVertical: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hotelName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  meta: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  price: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  status: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  cancelBtn: {
    marginTop: 12,
    height: 40,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    color: COLORS.textSecondary,
  },
});
