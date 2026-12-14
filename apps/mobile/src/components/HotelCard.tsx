import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Hotel } from '@hotel-booking/shared';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';

interface HotelCardProps {
  hotel: Hotel;
  onPress: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
}

export function HotelCard({
  hotel,
  onPress,
  isFavorite = false,
  onToggleFavorite,
}: HotelCardProps) {
  const displayPrice = hotel.minPrice ?? hotel.pricePerNightFrom;

  return (
    <TouchableOpacity activeOpacity={0.88} style={styles.card} onPress={onPress}>
      {hotel.thumbnailUrl ? (
        <Image source={{ uri: hotel.thumbnailUrl }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Ionicons name="business-outline" size={28} color={COLORS.placeholder} />
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.name} numberOfLines={2}>
            {hotel.name}
          </Text>
          <TouchableOpacity
            onPress={onToggleFavorite}
            disabled={!onToggleFavorite}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavorite ? COLORS.error : COLORS.placeholder}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.ratingRow}>
          <Ionicons name="star" size={14} color={COLORS.star} />
          <Text style={styles.ratingText}>{hotel.rating.toFixed(1)}</Text>
          <Text style={styles.reviewText} numberOfLines={1}>
            ({hotel.reviewCount} reviews)
          </Text>
        </View>

        {hotel.supportsHourly && hotel.minHourlyPrice ? (
          <View style={styles.hourlyBadge}>
            <Ionicons name="time-outline" size={12} color={COLORS.primary} />
            <Text style={styles.hourlyBadgeText} numberOfLines={1}>
              Từ {formatCurrency(hotel.minHourlyPrice)}/giờ
            </Text>
          </View>
        ) : null}

        <View style={styles.bottomRow}>
          {displayPrice !== undefined ? (
            <Text style={styles.price}>
              {formatCurrency(displayPrice)}
              <Text style={styles.perNight}> / night</Text>
            </Text>
          ) : (
            <Text style={styles.perNight}>Xem giá phòng</Text>
          )}
          <Ionicons name="chevron-forward" size={16} color={COLORS.placeholder} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  image: {
    width: 96,
    height: 96,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.secondary,
  },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    marginLeft: SPACING.md,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.h3,
    flex: 1,
    color: COLORS.text,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  ratingText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviewText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
  },
  hourlyBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    marginTop: 5,
  },
  hourlyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  perNight: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
});
