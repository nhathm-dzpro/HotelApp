import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Hotel } from '@hotel-booking/shared';
import { COLORS } from '../constants/colors';
import { formatCurrency } from '../utils/formatCurrency';

interface HotelCardProps {
  hotel: Hotel;
  onPress: () => void;
}

export function HotelCard({ hotel, onPress }: HotelCardProps) {
  return (
    <TouchableOpacity activeOpacity={0.85} style={styles.card} onPress={onPress}>
      {hotel.thumbnailUrl ? (
        <Image source={{ uri: hotel.thumbnailUrl }} style={styles.image} />
      ) : (
        <View style={styles.image} />
      )}
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <Text style={styles.name} numberOfLines={1}>
            {hotel.name}
          </Text>
          <Text style={styles.rating}>★ {hotel.rating.toFixed(1)}</Text>
        </View>
        <Text style={styles.location} numberOfLines={1}>
          {hotel.address}, {hotel.city}
        </Text>
        {hotel.pricePerNightFrom !== undefined ? (
          <Text style={styles.price}>
            {formatCurrency(hotel.pricePerNightFrom)}
            <Text style={styles.perNight}> / đêm</Text>
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  image: {
    width: '100%',
    height: 170,
    backgroundColor: COLORS.border,
  },
  content: {
    padding: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  rating: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondary,
  },
  location: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  price: {
    marginTop: 8,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  perNight: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
});
