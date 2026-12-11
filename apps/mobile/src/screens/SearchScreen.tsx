import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Hotel } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Input } from '../components/Input';
import { HotelCard } from '../components/HotelCard';
import { useDebounce } from '../hooks/useDebounce';
import { hotelService } from '../services/hotel.service';
import { COLORS } from '../constants/colors';

export function SearchScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 400);
  const [results, setResults] = useState<Hotel[]>([]);

  useEffect(() => {
    hotelService
      .getHotels({ search: debouncedQuery || undefined, limit: 20 })
      .then((res) => setResults(res.items))
      .catch(() => setResults([]));
  }, [debouncedQuery]);

  return (
    <ScreenWrapper>
      <Text style={styles.heading}>Tìm kiếm khách sạn</Text>
      <Input
        value={query}
        onChangeText={setQuery}
        placeholder="Nhập tên khách sạn, thành phố..."
      />
      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <HotelCard
            hotel={item}
            onPress={() => navigation.navigate('HotelDetail', { hotelId: item.id })}
          />
        )}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.empty}>Không tìm thấy kết quả phù hợp.</Text>}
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
