import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SHADOWS, SPACING } from '../theme/theme';

interface ProviderBrandMeta {
  logoUrl: string;
  brandColor: string;
  shortLabel: string;
}

const PROVIDER_BRANDS: Record<string, ProviderBrandMeta> = {
  VCB: {
    logoUrl: 'https://api.vietqr.io/img/VCB.png',
    brandColor: '#006B3D',
    shortLabel: 'VCB',
  },
  TCB: {
    logoUrl: 'https://api.vietqr.io/img/TCB.png',
    brandColor: '#D91E2A',
    shortLabel: 'TCB',
  },
  MB: {
    logoUrl: 'https://api.vietqr.io/img/MB.png',
    brandColor: '#141ED2',
    shortLabel: 'MB',
  },
  BIDV: {
    logoUrl: 'https://api.vietqr.io/img/BIDV.png',
    brandColor: '#005A8C',
    shortLabel: 'BIDV',
  },
  ACB: {
    logoUrl: 'https://api.vietqr.io/img/ACB.png',
    brandColor: '#0072BC',
    shortLabel: 'ACB',
  },
  TPB: {
    logoUrl: 'https://api.vietqr.io/img/TPB.png',
    brandColor: '#6B2D90',
    shortLabel: 'TPB',
  },
  MOMO: {
    logoUrl: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-MoMo-Square.png',
    brandColor: '#A50064',
    shortLabel: 'MoMo',
  },
  ZALOPAY: {
    logoUrl: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay-Square.png',
    brandColor: '#0068FF',
    shortLabel: 'Zalo',
  },
  VNPAY: {
    logoUrl: 'https://cdn.haitrieu.com/wp-content/uploads/2022/10/Icon-VNPAY-QR.png',
    brandColor: '#005BAA',
    shortLabel: 'VNPAY',
  },
};

interface ProviderCardProps {
  code: string;
  name: string;
  selected: boolean;
  onPress: () => void;
}

export function ProviderCard({ code, name, selected, onPress }: ProviderCardProps) {
  const [imageError, setImageError] = useState(false);

  const brand = PROVIDER_BRANDS[code.toUpperCase()] ?? {
    logoUrl: '',
    brandColor: COLORS.primary,
    shortLabel: code.slice(0, 4).toUpperCase(),
  };

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.card, selected && styles.cardSelected]}
    >
      {selected ? (
        <View style={styles.checkBadge}>
          <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
        </View>
      ) : null}

      <View style={styles.logoWrap}>
        {brand.logoUrl && !imageError ? (
          <Image
            source={{ uri: brand.logoUrl }}
            style={styles.logo}
            resizeMode="contain"
            onError={() => setImageError(true)}
          />
        ) : (
          <View style={[styles.fallbackBadge, { backgroundColor: brand.brandColor }]}>
            <Text style={styles.fallbackText} numberOfLines={1}>
              {brand.shortLabel}
            </Text>
          </View>
        )}
      </View>

      <Text
        style={[styles.name, selected && styles.nameSelected]}
        numberOfLines={2}
      >
        {name}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 102,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...SHADOWS.subtle,
  },
  cardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: '#EEF3FA',
  },
  checkBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  logoWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  logo: {
    width: 46,
    height: 46,
  },
  fallbackBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  fallbackText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: -0.2,
  },
  name: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'center',
  },
  nameSelected: {
    color: COLORS.primary,
  },
});
