import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useBookingStore } from '../store/bookingStore';
import { addDaysIso, getTodayIso } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Booking'>;

export function BookingScreen({ route, navigation }: Props) {
  const { hotelId, roomId, roomName, pricePerNight } = route.params;
  const createBooking = useBookingStore((s) => s.createBooking);
  const isLoading = useBookingStore((s) => s.isLoading);

  const [checkInDate, setCheckInDate] = useState(getTodayIso());
  const [checkOutDate, setCheckOutDate] = useState(addDaysIso(1));
  const [guests, setGuests] = useState('2');
  const [specialRequests, setSpecialRequests] = useState('');

  const handleConfirm = async () => {
    try {
      await createBooking({
        hotelId,
        roomId,
        checkInDate,
        checkOutDate,
        guests: Number(guests) || 1,
        specialRequests: specialRequests || undefined,
      });
      Alert.alert('Thành công', 'Đặt phòng thành công!', [
        { text: 'OK', onPress: () => navigation.navigate('MainTabs', { screen: 'MyBookings' }) },
      ]);
    } catch (err) {
      Alert.alert('Lỗi đặt phòng', (err as Error).message || 'Vui lòng kiểm tra lại thông tin');
    }
  };

  return (
    <ScreenWrapper>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Xác nhận đặt phòng</Text>
        <Text style={styles.subtitle}>
          {roomName} • {formatCurrency(pricePerNight)} / đêm
        </Text>

        <Input
          label="Ngày nhận phòng (YYYY-MM-DD)"
          value={checkInDate}
          onChangeText={setCheckInDate}
        />
        <Input
          label="Ngày trả phòng (YYYY-MM-DD)"
          value={checkOutDate}
          onChangeText={setCheckOutDate}
        />
        <Input
          label="Số khách"
          value={guests}
          onChangeText={setGuests}
          keyboardType="number-pad"
        />
        <Input
          label="Yêu cầu đặc biệt (tùy chọn)"
          value={specialRequests}
          onChangeText={setSpecialRequests}
          placeholder="Nhận phòng sớm, tầng cao..."
        />

        <Button title="Xác nhận đặt phòng" onPress={handleConfirm} loading={isLoading} />
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 12,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 20,
  },
});
