import React, { useCallback, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppNotification } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Loading } from '../components/Loading';
import { useNotificationStore } from '../store/notificationStore';
import { formatDate } from '../utils/formatDate';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

function getNotificationIcon(type: string) {
  if (type === 'booking_confirmed') {
    return {
      name: 'checkmark-circle-outline' as const,
      color: COLORS.success,
      bg: '#E8F7EF',
    };
  }
  if (type === 'booking_cancelled') {
    return {
      name: 'close-circle-outline' as const,
      color: COLORS.error,
      bg: '#FDECEC',
    };
  }
  return {
    name: 'notifications-outline' as const,
    color: COLORS.primary,
    bg: COLORS.secondary,
  };
}

export function NotificationsScreen({ navigation }: Props) {
  const { notifications, unreadCount, isLoading, fetchNotifications, markAllRead } =
    useNotificationStore();
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      await fetchNotifications();
    } finally {
      setRefreshing(false);
    }
  }, [fetchNotifications]);

  useFocusEffect(
    useCallback(() => {
      void loadNotifications();
    }, [loadNotifications]),
  );

  if (isLoading && notifications.length === 0) {
    return <Loading message="Đang tải thông báo..." />;
  }

  const renderItem = ({ item }: { item: AppNotification }) => {
    const iconMeta = getNotificationIcon(item.type);

    return (
      <View style={[styles.card, !item.isRead && styles.cardUnread]}>
        <View style={[styles.iconBox, { backgroundColor: iconMeta.bg }]}>
          <Ionicons name={iconMeta.name} size={22} color={iconMeta.color} />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
            {!item.isRead ? <View style={styles.unreadDot} /> : null}
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.date}>{formatDate(item.createdAt)}</Text>
        </View>
      </View>
    );
  };

  return (
    <ScreenWrapper>
      <Header
        title="Notifications"
        onBack={() => navigation.goBack()}
        rightIcon={unreadCount > 0 ? 'checkmark-done-outline' : undefined}
        onRightPress={unreadCount > 0 ? () => void markAllRead() : undefined}
      />

      {unreadCount > 0 ? (
        <View style={styles.topActionRow}>
          <Text style={styles.unreadCountText}>{unreadCount} thông báo chưa đọc</Text>
          <TouchableOpacity onPress={() => void markAllRead()}>
            <Text style={styles.markReadLink}>Đánh dấu đã đọc tất cả</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <FlatList
        data={notifications}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadNotifications();
            }}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="notifications-off-outline" size={42} color={COLORS.placeholder} />
            <Text style={styles.emptyTitle}>Chưa có thông báo</Text>
            <Text style={styles.emptySubtitle}>
              Thông báo xác nhận hoặc hủy đặt phòng của bạn sẽ xuất hiện tại đây.
            </Text>
          </View>
        }
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  unreadCountText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  markReadLink: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
  },
  listContent: {
    paddingBottom: SPACING.xxl,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.subtle,
  },
  cardUnread: {
    borderColor: COLORS.secondary,
    backgroundColor: '#FAFBFD',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.h3,
    fontSize: 15,
    color: COLORS.text,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  message: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  date: {
    ...TYPOGRAPHY.caption,
    color: COLORS.placeholder,
    marginTop: 6,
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
