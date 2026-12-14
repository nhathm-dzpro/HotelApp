import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingType, HotelDetail, Room } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { Loading } from '../components/Loading';
import { Button } from '../components/Button';
import { hotelService } from '../services/hotel.service';
import { useFavoriteStore } from '../store/favoriteStore';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'HotelDetail'>;
type DetailTab = 'overview' | 'rooms' | 'reviews';

const AMENITY_ICONS: { label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { label: 'WiFi', icon: 'wifi-outline' },
  { label: 'Pool', icon: 'water-outline' },
  { label: 'Spa', icon: 'flower-outline' },
  { label: 'Restaurant', icon: 'restaurant-outline' },
  { label: 'Parking', icon: 'car-outline' },
];

export function HotelDetailScreen({ route, navigation }: Props) {
  const { hotelId } = route.params;
  const [hotel, setHotel] = useState<HotelDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const { favoriteMap, toggleFavorite } = useFavoriteStore();
  const isFavorite = Boolean(favoriteMap[hotelId]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [bookingType, setBookingType] = useState<BookingType>('OVERNIGHT');

  useEffect(() => {
    hotelService
      .getHotelDetail(hotelId)
      .then((data) => {
        setHotel(data);
        if (data.rooms.length > 0) {
          setSelectedRoom(data.rooms[0]);
        }
      })
      .catch(() => setHotel(null))
      .finally(() => setLoading(false));
  }, [hotelId]);

  const handleSelectRoom = (room: Room) => {
    setSelectedRoom(room);
    if (!room.supportsHourly || !room.hourlyPrice) {
      setBookingType('OVERNIGHT');
    }
  };

  if (loading) {
    return <Loading message="Đang tải thông tin khách sạn..." />;
  }

  if (!hotel) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Không tìm thấy thông tin khách sạn.</Text>
          <Button title="Quay lại" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  const heroImage = hotel.images[0] ?? hotel.thumbnailUrl;
  const canBookHourly = Boolean(selectedRoom?.supportsHourly && selectedRoom?.hourlyPrice);
  const effectiveBookingType: BookingType = canBookHourly ? bookingType : 'OVERNIGHT';
  const activePrice =
    effectiveBookingType === 'HOURLY' && selectedRoom?.hourlyPrice
      ? selectedRoom.hourlyPrice
      : selectedRoom?.price ?? hotel.minPrice ?? hotel.pricePerNightFrom ?? 0;

  const handleBookNow = () => {
    const roomToBook = selectedRoom ?? hotel.rooms[0];
    if (!roomToBook) {
      Alert.alert('Hết phòng', 'Khách sạn hiện chưa có loại phòng khả dụng.');
      return;
    }
    navigation.navigate('Booking', {
      hotelId: hotel.id,
      roomId: roomToBook.id,
      bookingType: effectiveBookingType,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Full-bleed Hero Image with floating buttons */}
        <View style={styles.heroContainer}>
          {heroImage ? (
            <Image source={{ uri: heroImage }} style={styles.heroImage} />
          ) : (
            <View style={[styles.heroImage, styles.heroPlaceholder]} />
          )}

          <View style={styles.floatingHeader}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.circleBtn}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.text} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.circleBtn}
              onPress={() => void toggleFavorite(hotelId)}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={20}
                color={isFavorite ? COLORS.error : COLORS.text}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Rounded Content Sheet */}
        <View style={styles.sheet}>
          <Text style={styles.hotelName}>{hotel.name}</Text>

          <View style={styles.ratingRow}>
            <Ionicons name="star" size={15} color={COLORS.star} />
            <Text style={styles.ratingValue}>{hotel.rating.toFixed(1)}</Text>
            <Text style={styles.reviewCount}>({hotel.reviewCount} reviews)</Text>
          </View>

          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={15} color={COLORS.textSecondary} />
            <Text style={styles.addressText}>
              {hotel.address}, {hotel.city}
            </Text>
          </View>

          {/* 5 Amenity Icons Row */}
          <View style={styles.amenitiesRow}>
            {AMENITY_ICONS.map((item) => (
              <View key={item.label} style={styles.amenityItem}>
                <View style={styles.amenityIconBox}>
                  <Ionicons name={item.icon} size={19} color={COLORS.primary} />
                </View>
                <Text style={styles.amenityLabel}>{item.label}</Text>
              </View>
            ))}
          </View>

          {/* Segmented Control for Hourly-capable room */}
          {canBookHourly ? (
            <View style={styles.segmentedWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.segmentBtn,
                  effectiveBookingType === 'OVERNIGHT' && styles.segmentBtnActive,
                ]}
                onPress={() => setBookingType('OVERNIGHT')}
              >
                <Ionicons
                  name="moon-outline"
                  size={15}
                  color={effectiveBookingType === 'OVERNIGHT' ? COLORS.white : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    effectiveBookingType === 'OVERNIGHT' && styles.segmentTextActive,
                  ]}
                >
                  Đặt theo đêm
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[
                  styles.segmentBtn,
                  effectiveBookingType === 'HOURLY' && styles.segmentBtnActive,
                ]}
                onPress={() => setBookingType('HOURLY')}
              >
                <Ionicons
                  name="time-outline"
                  size={15}
                  color={effectiveBookingType === 'HOURLY' ? COLORS.white : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.segmentText,
                    effectiveBookingType === 'HOURLY' && styles.segmentTextActive,
                  ]}
                >
                  Đặt theo giờ
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* 3-Tab Switcher */}
          <View style={styles.tabsRow}>
            {(
              [
                { key: 'overview', label: 'Overview' },
                { key: 'rooms', label: `Rooms (${hotel.rooms.length})` },
                { key: 'reviews', label: `Reviews (${hotel.reviews.length})` },
              ] as { key: DetailTab; label: string }[]
            ).map((tab) => {
              const isActive = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.tabButton, isActive && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab.key)}
                >
                  <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Tab Content */}
          {activeTab === 'overview' ? (
            <View style={styles.tabContent}>
              <Text style={styles.descriptionText}>
                {hotel.description ||
                  'Khách sạn đạt tiêu chuẩn hiện đại, vị trí thuận tiện và không gian nghỉ dưỡng thoải mái.'}
              </Text>
            </View>
          ) : null}

          {activeTab === 'rooms' ? (
            <View style={styles.tabContent}>
              {hotel.rooms.map((room) => {
                const isSelected = selectedRoom?.id === room.id;
                const roomThumb = room.images[0]?.imageUrl ?? hotel.thumbnailUrl;
                return (
                  <TouchableOpacity
                    key={room.id}
                    activeOpacity={0.85}
                    style={[styles.roomCard, isSelected && styles.roomCardSelected]}
                    onPress={() => handleSelectRoom(room)}
                  >
                    {roomThumb ? (
                      <Image source={{ uri: roomThumb }} style={styles.roomThumb} />
                    ) : (
                      <View style={[styles.roomThumb, styles.heroPlaceholder]} />
                    )}
                    <View style={styles.roomInfo}>
                      <View style={styles.roomTopRow}>
                        <Text style={styles.roomName} numberOfLines={1}>
                          {room.roomType}
                        </Text>
                        <Ionicons
                          name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                          size={20}
                          color={isSelected ? COLORS.primary : COLORS.placeholder}
                        />
                      </View>
                      <Text style={styles.roomMeta}>
                        {room.capacity} guests • {room.quantity} available
                      </Text>
                      <Text style={styles.roomPrice}>
                        {formatCurrency(room.price)}
                        <Text style={styles.perNight}> / night</Text>
                      </Text>
                      {room.supportsHourly && room.hourlyPrice ? (
                        <View style={styles.roomHourlyRow}>
                          <Ionicons name="time-outline" size={12} color={COLORS.primary} />
                          <Text style={styles.roomHourlyText}>
                            Theo giờ: {formatCurrency(room.hourlyPrice)} / giờ
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {activeTab === 'reviews' ? (
            <View style={styles.tabContent}>
              {hotel.reviews.length > 0 ? (
                hotel.reviews.map((review) => (
                  <View key={review.id} style={styles.reviewCard}>
                    <View style={styles.reviewHeader}>
                      <Text style={styles.reviewerName}>{review.userName || 'Khách hàng'}</Text>
                      <View style={styles.reviewRatingBadge}>
                        <Ionicons name="star" size={12} color={COLORS.star} />
                        <Text style={styles.reviewRatingText}>{review.rating}.0</Text>
                      </View>
                    </View>
                    <Text style={styles.reviewDate}>{formatDate(review.createdAt)}</Text>
                    {review.comment ? (
                      <Text style={styles.reviewComment}>{review.comment}</Text>
                    ) : null}
                  </View>
                ))
              ) : (
                <Text style={styles.emptySmall}>Chưa có đánh giá nào cho khách sạn này.</Text>
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Fixed Bottom Booking Bar */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomPrice}>
            {formatCurrency(activePrice)}
            <Text style={styles.perNight}>
              {effectiveBookingType === 'HOURLY' ? ' / giờ' : ' / night'}
            </Text>
          </Text>
          {selectedRoom ? (
            <Text style={styles.selectedRoomHint} numberOfLines={1}>
              {selectedRoom.roomType}
            </Text>
          ) : null}
        </View>
        <Button title="Book Now" onPress={handleBookNow} style={styles.bookNowBtn} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  heroContainer: {
    position: 'relative',
    width: '100%',
    height: 270,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.secondary,
  },
  heroPlaceholder: {
    backgroundColor: COLORS.secondary,
  },
  floatingHeader: {
    position: 'absolute',
    top: 48,
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.subtle,
  },
  sheet: {
    marginTop: -24,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
  },
  hotelName: {
    ...TYPOGRAPHY.h1,
    fontSize: 22,
    color: COLORS.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: SPACING.sm,
  },
  ratingValue: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviewCount: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  addressText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    flex: 1,
  },
  amenitiesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.xl,
    marginBottom: SPACING.xl,
  },
  amenityItem: {
    alignItems: 'center',
    gap: 6,
  },
  amenityIconBox: {
    width: 46,
    height: 46,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amenityLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  segmentedWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: BORDER_RADIUS.sm + 2,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segmentText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  roomHourlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  roomHourlyText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: COLORS.primary,
  },
  tabLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabLabelActive: {
    color: COLORS.primary,
  },
  tabContent: {
    gap: SPACING.md,
  },
  descriptionText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    lineHeight: 23,
  },
  roomCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roomCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.surface,
  },
  roomThumb: {
    width: 76,
    height: 76,
    borderRadius: BORDER_RADIUS.md,
  },
  roomInfo: {
    flex: 1,
    marginLeft: SPACING.md,
    justifyContent: 'space-between',
  },
  roomTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  roomName: {
    ...TYPOGRAPHY.h3,
    flex: 1,
    color: COLORS.text,
  },
  roomMeta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  roomPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  perNight: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  reviewCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewerName: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '600',
    color: COLORS.text,
  },
  reviewRatingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewRatingText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviewDate: {
    ...TYPOGRAPHY.caption,
    color: COLORS.placeholder,
    marginTop: 2,
  },
  reviewComment: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  bottomPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  selectedRoomHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    maxWidth: 160,
  },
  bookNowBtn: {
    minWidth: 144,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  emptySmall: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: SPACING.lg,
  },
});
