import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { HotelCard } from '../components/HotelCard';
import { Loading } from '../components/Loading';
import { useFavoriteStore } from '../store/favoriteStore';
import { COLORS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Favorites'>;

export function FavoritesScreen({ navigation }: Props) {
  const { favoriteHotels, favoriteMap, isLoading, fetchFavorites, toggleFavorite } =
    useFavoriteStore();
  const [refreshing, setRefreshing] = useState(false);

  const loadFavorites = useCallback(async () => {
    try {
      await fetchFavorites();
    } finally {
      setRefreshing(false);
    }
  }, [fetchFavorites]);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites();
    }, [loadFavorites]),
  );

  if (isLoading && favoriteHotels.length === 0) {
    return <Loading message="Đang tải danh sách yêu thích..." />;
  }

  return (
    <ScreenWrapper>
      <Header title="Favorites" onBack={() => navigation.goBack()} />

      <FlatList
        data={favoriteHotels}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadFavorites();
            }}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <HotelCard
            hotel={item}
            isFavorite={Boolean(favoriteMap[item.id])}
            onToggleFavorite={() => void toggleFavorite(item.id)}
            onPress={() => navigation.navigate('HotelDetail', { hotelId: item.id })}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="heart-outline" size={42} color={COLORS.placeholder} />
            <Text style={styles.emptyTitle}>Chưa có khách sạn yêu thích</Text>
            <Text style={styles.emptySubtitle}>
              Nhấn biểu tượng trái tim trên khách sạn bạn thích để lưu lại tại đây.
            </Text>
          </View>
        }
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl + 20,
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
});
