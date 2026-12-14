import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  CompositeNavigationProp,
  RouteProp,
  useNavigation,
  useRoute,
} from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BookingType, Hotel, HotelSearchParams } from '@hotel-booking/shared';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { HotelCard } from '../components/HotelCard';
import { useDebounce } from '../hooks/useDebounce';
import { hotelService } from '../services/hotel.service';
import { useFavoriteStore } from '../store/favoriteStore';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type SearchNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Search'>,
  NativeStackNavigationProp<RootStackParamList>
>;
type SearchRouteProp = RouteProp<MainTabParamList, 'Search'>;

type SortOption = NonNullable<HotelSearchParams['sortBy']>;
type SearchBookingMode = 'ALL' | BookingType;

const BOOKING_MODE_CHIPS: { key: SearchBookingMode; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'OVERNIGHT', label: 'Theo đêm' },
  { key: 'HOURLY', label: 'Theo giờ (1–2h)' },
];

const RATING_CHIPS: { label: string; value?: number }[] = [
  { label: 'All', value: undefined },
  { label: '5★', value: 5 },
  { label: '4★', value: 4 },
  { label: '3★', value: 3 },
];

const SORT_OPTIONS: { label: string; value: SortOption }[] = [
  { label: 'Highest Rated', value: 'rating' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
];

export function SearchScreen() {
  const navigation = useNavigation<SearchNavProp>();
  const route = useRoute<SearchRouteProp>();

  const [keyword, setKeyword] = useState(route.params?.keyword ?? '');
  const [selectedCity, setSelectedCity] = useState<string | undefined>(route.params?.city);
  const [bookingMode, setBookingMode] = useState<SearchBookingMode>(
    route.params?.bookingType ?? 'ALL',
  );
  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('rating');

  // Draft filter states inside modal
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [draftMinPrice, setDraftMinPrice] = useState('');
  const [draftMaxPrice, setDraftMaxPrice] = useState('');
  const [draftSortBy, setDraftSortBy] = useState<SortOption>('rating');

  const [results, setResults] = useState<Hotel[]>([]);
  const { favoriteMap, toggleFavorite } = useFavoriteStore();
  const [loading, setLoading] = useState(false);

  const debouncedKeyword = useDebounce(keyword, 350);

  // Sync params when navigated from HomeScreen (e.g. Popular Destinations or Hourly filter)
  useEffect(() => {
    if (route.params?.city !== undefined) {
      setSelectedCity(route.params.city);
    }
    if (route.params?.keyword !== undefined) {
      setKeyword(route.params.keyword);
    }
    if (route.params?.bookingType !== undefined) {
      setBookingMode(route.params.bookingType);
    }
  }, [route.params?.city, route.params?.keyword, route.params?.bookingType]);

  const fetchHotels = useCallback(async () => {
    setLoading(true);
    try {
      const parsedMin = minPrice.trim() ? Number(minPrice.trim()) : undefined;
      const parsedMax = maxPrice.trim() ? Number(maxPrice.trim()) : undefined;

      const res = await hotelService.getHotels({
        keyword: debouncedKeyword.trim() || undefined,
        city: selectedCity || undefined,
        bookingType: bookingMode === 'ALL' ? undefined : bookingMode,
        minRating,
        minPrice: parsedMin && !Number.isNaN(parsedMin) ? parsedMin : undefined,
        maxPrice: parsedMax && !Number.isNaN(parsedMax) ? parsedMax : undefined,
        sortBy,
        limit: 30,
      });
      setResults(res.items);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, selectedCity, bookingMode, minRating, minPrice, maxPrice, sortBy]);

  useEffect(() => {
    void fetchHotels();
  }, [fetchHotels]);

  const openFilterModal = () => {
    setDraftMinPrice(minPrice);
    setDraftMaxPrice(maxPrice);
    setDraftSortBy(sortBy);
    setFilterModalVisible(true);
  };

  const applyFilters = () => {
    setMinPrice(draftMinPrice);
    setMaxPrice(draftMaxPrice);
    setSortBy(draftSortBy);
    setFilterModalVisible(false);
  };

  const resetFilters = () => {
    setDraftMinPrice('');
    setDraftMaxPrice('');
    setDraftSortBy('rating');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('rating');
    setMinRating(undefined);
    setSelectedCity(undefined);
    setBookingMode('ALL');
    setFilterModalVisible(false);
  };

  return (
    <ScreenWrapper>
      <Header title="Search Results" onBack={() => navigation.navigate('Home')} />

      <Input
        leftIcon="search-outline"
        value={keyword}
        onChangeText={setKeyword}
        placeholder={
          selectedCity ? `Search in ${selectedCity}...` : 'Search hotels, destinations...'
        }
      />

      {selectedCity ? (
        <View style={styles.activeCityRow}>
          <View style={styles.activeCityBadge}>
            <Ionicons name="location-outline" size={14} color={COLORS.primary} />
            <Text style={styles.activeCityText}>{selectedCity}</Text>
            <TouchableOpacity onPress={() => setSelectedCity(undefined)}>
              <Ionicons name="close-circle" size={16} color={COLORS.primary} />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Booking Mode Quick Chips */}
      <View style={styles.modeChipsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {BOOKING_MODE_CHIPS.map((chip) => {
            const isActive = bookingMode === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                activeOpacity={0.8}
                style={[styles.modeChip, isActive && styles.chipActive]}
                onPress={() => setBookingMode(chip.key)}
              >
                {chip.key === 'HOURLY' ? (
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={isActive ? COLORS.white : COLORS.primary}
                  />
                ) : null}
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Horizontal Filter Chips */}
      <View style={styles.chipsRowWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {RATING_CHIPS.map((chip) => {
            const isActive = minRating === chip.value;
            return (
              <TouchableOpacity
                key={chip.label}
                activeOpacity={0.8}
                style={[styles.chip, isActive && styles.chipActive]}
                onPress={() => setMinRating(chip.value)}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.filterChip}
            onPress={openFilterModal}
          >
            <Ionicons name="options-outline" size={15} color={COLORS.primary} />
            <Text style={styles.filterChipText}>Filter</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => String(item.id)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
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
              <Ionicons name="search-outline" size={38} color={COLORS.placeholder} />
              <Text style={styles.emptyTitle}>Không tìm thấy khách sạn phù hợp</Text>
              <Text style={styles.emptySubtitle}>
                Thử đổi từ khóa tìm kiếm hoặc nới lỏng bộ lọc giá và sao.
              </Text>
            </View>
          }
        />
      )}

      {/* Filter Modal */}
      <Modal
        visible={filterModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter & Sort</Text>
              <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalLabel}>Price Range (VND / night)</Text>
            <View style={styles.priceInputsRow}>
              <View style={styles.priceInputCol}>
                <Input
                  value={draftMinPrice}
                  onChangeText={setDraftMinPrice}
                  keyboardType="number-pad"
                  placeholder="Min (e.g. 1000000)"
                />
              </View>
              <View style={styles.priceInputCol}>
                <Input
                  value={draftMaxPrice}
                  onChangeText={setDraftMaxPrice}
                  keyboardType="number-pad"
                  placeholder="Max (e.g. 5000000)"
                />
              </View>
            </View>

            <Text style={styles.modalLabel}>Sort By</Text>
            <View style={styles.sortList}>
              {SORT_OPTIONS.map((opt) => {
                const selected = draftSortBy === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    activeOpacity={0.8}
                    style={[styles.sortOption, selected && styles.sortOptionSelected]}
                    onPress={() => setDraftSortBy(opt.value)}
                  >
                    <Text style={[styles.sortOptionText, selected && styles.sortOptionTextSelected]}>
                      {opt.label}
                    </Text>
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Reset"
                variant="outline"
                onPress={resetFilters}
                style={styles.modalActionBtn}
              />
              <Button
                title="Apply Filters"
                onPress={applyFilters}
                style={styles.modalActionBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  activeCityRow: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
  },
  activeCityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  activeCityText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  modeChipsWrapper: {
    marginBottom: SPACING.sm,
  },
  modeChip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipsRowWrapper: {
    marginBottom: SPACING.md,
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  chip: {
    height: 36,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
  },
  chipTextActive: {
    color: COLORS.white,
  },
  filterChip: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
  },
  filterChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.primary,
    fontWeight: '600',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl,
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    marginTop: SPACING.md,
    color: COLORS.text,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.bodySmall,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.sheet,
    borderTopRightRadius: BORDER_RADIUS.sheet,
    padding: SPACING.xxl,
    ...SHADOWS.card,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  modalLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  priceInputsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  priceInputCol: {
    flex: 1,
  },
  sortList: {
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  sortOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.secondary,
  },
  sortOptionText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '500',
  },
  sortOptionTextSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  modalActionBtn: {
    flex: 1,
  },
});
