import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  ImageBackground,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BookingType, Destination, Hotel } from '@hotel-booking/shared';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { HotelCard } from '../components/HotelCard';
import { Loading } from '../components/Loading';
import { useAuth } from '../hooks/useAuth';
import { hotelService } from '../services/hotel.service';
import { useFavoriteStore } from '../store/favoriteStore';
import { useNotificationStore } from '../store/notificationStore';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const PROMO_BANNER_URL =
  'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1000&q=80';

type HomeModeFilter = 'ALL' | BookingType;

const MODE_FILTER_CHIPS: { key: HomeModeFilter; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'OVERNIGHT', label: 'Theo đêm' },
  { key: 'HOURLY', label: 'Theo giờ (1–2h)' },
];

export function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const { user } = useAuth();
  const { favoriteMap, fetchFavorites, toggleFavorite } = useFavoriteStore();
  const { unreadCount, fetchNotifications } = useNotificationStore();

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [modeFilter, setModeFilter] = useState<HomeModeFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (selectedMode: HomeModeFilter = modeFilter) => {
      try {
        const [destRes, hotelRes] = await Promise.all([
          hotelService.getDestinations(),
          hotelService.getHotels({
            bookingType: selectedMode === 'ALL' ? undefined : selectedMode,
            limit: 12,
          }),
          fetchFavorites(),
          fetchNotifications(),
        ]);
        setDestinations(destRes);
        setHotels(hotelRes.items);
      } catch {
        // Keep previous data on network failure
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchFavorites, fetchNotifications, modeFilter],
  );

  useEffect(() => {
    void loadData(modeFilter);
  }, [loadData, modeFilter]);

  useFocusEffect(
    useCallback(() => {
      void fetchFavorites();
      void fetchNotifications();
    }, [fetchFavorites, fetchNotifications]),
  );

  const handleRefresh = () => {
    setRefreshing(true);
    void loadData(modeFilter);
  };

  if (loading) {
    return <Loading message="Đang tải danh sách khách sạn..." />;
  }

  return (
    <ScreenWrapper>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.primary}
          />
        }
      >
        {/* Top Greeting Header */}
        <View style={styles.headerRow}>
          <View style={styles.greetingBlock}>
            <Text style={styles.helloText}>
              Hello{user?.fullName ? `, ${user.fullName.split(' ')[0]}` : ','}
            </Text>
            <Text style={styles.morningText}>Good morning!</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.bellButton}
            onPress={() => navigation.navigate('Notifications')}
          >
            <Ionicons name="notifications-outline" size={21} color={COLORS.text} />
            {unreadCount > 0 ? <View style={styles.bellBadgeDot} /> : null}
          </TouchableOpacity>
        </View>

        {/* Rounded Search Trigger */}
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.searchBar}
          onPress={() => navigation.navigate('Search')}
        >
          <Ionicons name="search-outline" size={19} color={COLORS.placeholder} />
          <Text style={styles.searchPlaceholder}>Search hotels, destinations...</Text>
        </TouchableOpacity>

        {/* Promo Banner */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('Search')}
          style={styles.promoWrapper}
        >
          <ImageBackground
            source={{ uri: PROMO_BANNER_URL }}
            style={styles.promoBanner}
            imageStyle={styles.promoImage}
            resizeMode="cover"
          >
            <View style={styles.promoOverlay}>
              <View style={styles.promoTextBlock}>
                <Text style={styles.promoTitle}>Discover{'\n'}Amazing Hotels</Text>
                <Text style={styles.promoSubtitle}>Best deals. Better stays.</Text>
              </View>
              <View style={styles.promoArrowCircle}>
                <Ionicons name="arrow-forward" size={18} color={COLORS.primary} />
              </View>
            </View>
          </ImageBackground>
        </TouchableOpacity>

        {/* Popular Destinations */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Popular Destinations</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Search')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.seeAllText}>See all →</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={destinations}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.city}
          contentContainerStyle={styles.destinationsList}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.destinationCard}
              onPress={() => navigation.navigate('Search', { city: item.city })}
            >
              <Image source={{ uri: item.imageUrl }} style={styles.destinationImage} />
              <Text style={styles.destinationName} numberOfLines={1}>
                {item.city}
              </Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptySmall}>Chưa có điểm đến nổi bật.</Text>
          }
        />

        {/* Recommended Hotels */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recommended Hotels</Text>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate('Search', {
                bookingType: modeFilter === 'ALL' ? undefined : modeFilter,
              })
            }
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.seeAllText}>See all →</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Booking Type Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.modeChipsRow}
        >
          {MODE_FILTER_CHIPS.map((chip) => {
            const isActive = modeFilter === chip.key;
            return (
              <TouchableOpacity
                key={chip.key}
                activeOpacity={0.8}
                style={[styles.modeChip, isActive && styles.modeChipActive]}
                onPress={() => setModeFilter(chip.key)}
              >
                {chip.key === 'HOURLY' ? (
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={isActive ? COLORS.white : COLORS.primary}
                  />
                ) : null}
                <Text style={[styles.modeChipText, isActive && styles.modeChipTextActive]}>
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {hotels.length > 0 ? (
          hotels.map((hotel) => (
            <HotelCard
              key={hotel.id}
              hotel={hotel}
              isFavorite={Boolean(favoriteMap[hotel.id])}
              onToggleFavorite={() => void toggleFavorite(hotel.id)}
              onPress={() => navigation.navigate('HotelDetail', { hotelId: hotel.id })}
            />
          ))
        ) : (
          <Text style={styles.emptyText}>Chưa có khách sạn nào.</Text>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  greetingBlock: {
    flex: 1,
  },
  helloText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  morningText: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
    marginTop: 2,
  },
  bellButton: {
    width: 42,
    height: 42,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.subtle,
  },
  bellBadgeDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.error,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  searchBar: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md + 2,
    gap: SPACING.sm + 2,
    marginBottom: SPACING.lg,
    ...SHADOWS.subtle,
  },
  searchPlaceholder: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.placeholder,
    fontSize: 14,
  },
  promoWrapper: {
    marginBottom: SPACING.xl,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  promoBanner: {
    height: 146,
    width: '100%',
  },
  promoImage: {
    borderRadius: BORDER_RADIUS.lg,
  },
  promoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 61, 122, 0.45)',
    padding: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  promoTextBlock: {
    flex: 1,
  },
  promoTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    color: COLORS.white,
  },
  promoSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  promoArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  modeChipsRow: {
    gap: SPACING.sm,
    marginBottom: SPACING.md,
    paddingVertical: 2,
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
  modeChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  modeChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  modeChipTextActive: {
    color: COLORS.white,
  },
  seeAllText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.accent,
    fontWeight: '600',
  },
  destinationsList: {
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  destinationCard: {
    width: 102,
    alignItems: 'center',
  },
  destinationImage: {
    width: 102,
    height: 102,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.secondary,
    marginBottom: SPACING.sm - 2,
  },
  destinationName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    fontWeight: '600',
  },
  emptySmall: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
    marginTop: SPACING.xl,
    color: COLORS.textSecondary,
  },
});
