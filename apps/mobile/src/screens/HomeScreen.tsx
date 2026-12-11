import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Hotel } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { HotelCard } from '../components/HotelCard';
import { Loading } from '../components/Loading';
import { hotelService } from '../services/hotel.service';
import { COLORS } from '../constants/colors';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    hotelService
      .getHotels({ limit: 10 })
      .then((res) => setHotels(res.items))
      .catch(() => setHotels([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading message="Đang tải danh sách khách sạn..." />;

  return (
    <ScreenWrapper>
      <Text style={styles.heading}>Khám phá khách sạn</Text>
      <FlatList
        data={hotels}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <HotelCard
            hotel={item}
            onPress={() => navigation.navigate('HotelDetail', { hotelId: item.id })}
          />
        )}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.empty}>Chưa có khách sạn nào.</Text>}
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
  empty: {
    textAlign: 'center',
    marginTop: 40,
    color: COLORS.textSecondary,
  },
});
