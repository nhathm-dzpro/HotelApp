import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useBookingStore } from '../store/bookingStore';
import { addDaysIso, getTodayIso } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'Booking'>;

export function BookingScreen({ route, navigation }: Props) {
  const { roomId, roomType, price } = route.params;
  const createBooking = useBookingStore((s) => s.createBooking);
  const isLoading = useBookingStore((s) => s.isLoading);

  const [checkIn, setCheckIn] = useState(getTodayIso());
  const [checkOut, setCheckOut] = useState(addDaysIso(1));
  const [guestsCount, setGuestsCount] = useState('2');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const handleConfirm = async () => {
    try {
      await createBooking({
        roomId,
        checkIn,
        checkOut,
        guestsCount: Number(guestsCount) || 1,
        paymentMethod,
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
      <Header title="Book Room" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Xác nhận đặt phòng</Text>
          <Text style={styles.subtitle}>
            {roomType} • {formatCurrency(price)} / đêm
          </Text>

          <Input
            label="Ngày nhận phòng (YYYY-MM-DD)"
            value={checkIn}
            onChangeText={setCheckIn}
          />
          <Input
            label="Ngày trả phòng (YYYY-MM-DD)"
            value={checkOut}
            onChangeText={setCheckOut}
          />
          <Input
            label="Số khách"
            value={guestsCount}
            onChangeText={setGuestsCount}
            keyboardType="number-pad"
          />
          <Input
            label="Phương thức thanh toán (cash / card / momo)"
            value={paymentMethod}
            onChangeText={setPaymentMethod}
            autoCapitalize="none"
          />

          <Button title="Xác nhận đặt phòng" onPress={handleConfirm} loading={isLoading} />
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
