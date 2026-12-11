import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { HotelDetail } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Loading } from '../components/Loading';
import { Button } from '../components/Button';
import { hotelService } from '../services/hotel.service';
import { formatCurrency } from '../utils/formatCurrency';
import { COLORS } from '../constants/colors';

type Props = NativeStackScreenProps<RootStackParamList, 'HotelDetail'>;

export function HotelDetailScreen({ route, navigation }: Props) {
  const { hotelId } = route.params;
  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hotelService
      .getHotelDetail(hotelId)
      .then(setHotel)
      .catch(() => setHotel(null))
      .finally(() => setLoading(false));
  }, [hotelId]);

  if (loading) return <Loading message="Đang tải thông tin khách sạn..." />;
  if (!hotel) {
    return (
      <ScreenWrapper>
        <Text style={styles.empty}>Không tìm thấy thông tin khách sạn.</Text>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <Header title={hotel.name} onBack={() => navigation.goBack()} />
      <ScrollView showsVerticalScrollIndicator={false}>
        {hotel.thumbnailUrl ? (
          <Image source={{ uri: hotel.thumbnailUrl }} style={styles.hero} />
        ) : (
          <View style={styles.hero} />
        )}
        <Text style={styles.name}>{hotel.name}</Text>
        <Text style={styles.address}>
          {hotel.address}, {hotel.city} • ★ {hotel.rating.toFixed(1)}
        </Text>
        {hotel.description ? <Text style={styles.description}>{hotel.description}</Text> : null}

        <Text style={styles.sectionTitle}>Danh sách phòng</Text>
        {hotel.rooms.map((room) => (
          <View key={room.id} style={styles.roomCard}>
            <Text style={styles.roomName}>{room.roomType}</Text>
            <Text style={styles.roomMeta}>
              Tối đa {room.capacity} khách • Còn {room.quantity} phòng
            </Text>
            <Text style={styles.roomPrice}>{formatCurrency(room.price)} / đêm</Text>
            <Button
              title="Chọn phòng này"
              onPress={() =>
                navigation.navigate('Booking', {
                  roomId: room.id,
                  roomType: room.roomType,
                  price: room.price,
                })
              }
            />
          </View>
        ))}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  hero: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    marginTop: 8,
    backgroundColor: COLORS.border,
  },
  name: {
    marginTop: 14,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
  },
  address: {
    marginTop: 4,
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  description: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.text,
  },
  sectionTitle: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  roomCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roomName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  roomMeta: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  roomPrice: {
    marginVertical: 10,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  empty: {
    textAlign: 'center',
    marginTop: 40,
    color: COLORS.textSecondary,
  },
});
