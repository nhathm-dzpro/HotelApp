import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../theme';
import { HealthState } from '../hooks/useHealthCheck';

interface HealthStatusBannerProps {
  status: HealthState;
  detail: string;
  apiUrl: string;
  onRetry: () => void;
}

export function HealthStatusBanner({
  status,
  detail,
  apiUrl,
  onRetry,
}: HealthStatusBannerProps) {
  const dotColor =
    status === 'connected'
      ? COLORS.success
      : status === 'error'
        ? COLORS.danger
        : COLORS.warning;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.statusRow}>
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
          <Text style={styles.title} numberOfLines={1}>
            {detail}
          </Text>
        </View>
        <TouchableOpacity onPress={onRetry} activeOpacity={0.7}>
          <Text style={styles.retryText}>Kiểm tra lại</Text>
        </TouchableOpacity>
      </View>
      <Text style={styles.url} numberOfLines={1}>
        {apiUrl}/health
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: SPACING.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: RADII.pill,
  },
  title: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    flex: 1,
  },
  retryText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  url: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
