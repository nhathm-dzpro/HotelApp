import React, { useCallback, useState } from 'react';
import {
  Alert,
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
import { PaymentMethodDTO } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { usePaymentMethodStore } from '../store/paymentMethodStore';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentMethods'>;

export function PaymentMethodsScreen({ navigation }: Props) {
  const { methods, isLoading, fetchMethods, setDefaultMethod, removeMethod } =
    usePaymentMethodStore();
  const [refreshing, setRefreshing] = useState(false);

  const loadMethods = useCallback(async () => {
    try {
      await fetchMethods();
    } finally {
      setRefreshing(false);
    }
  }, [fetchMethods]);

  useFocusEffect(
    useCallback(() => {
      void loadMethods();
    }, [loadMethods]),
  );

  const handleSetDefault = async (item: PaymentMethodDTO) => {
    if (item.isDefault) return;
    try {
      await setDefaultMethod(item.id);
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể đặt làm mặc định');
    }
  };

  const handleRemove = (item: PaymentMethodDTO) => {
    Alert.alert(
      'Hủy liên kết tài khoản',
      `Bạn có chắc muốn hủy liên kết ${item.providerName} (${item.maskedAccount})?`,
      [
        { text: 'Không', style: 'cancel' },
        {
          text: 'Hủy liên kết',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMethod(item.id);
            } catch (err) {
              Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể hủy liên kết');
            }
          },
        },
      ],
    );
  };

  if (isLoading && methods.length === 0) {
    return <Loading message="Đang tải danh sách tài khoản liên kết..." />;
  }

  return (
    <ScreenWrapper>
      <Header title="Payment Methods" onBack={() => navigation.goBack()} />

      <FlatList
        data={methods}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadMethods();
            }}
            tintColor={COLORS.primary}
          />
        }
        renderItem={({ item }) => (
          <View style={[styles.card, item.isDefault && styles.cardDefault]}>
            <View style={styles.cardTop}>
              <View style={styles.iconBox}>
                <Ionicons
                  name={item.type === 'BANK' ? 'business-outline' : 'wallet-outline'}
                  size={21}
                  color={COLORS.primary}
                />
              </View>

              <View style={styles.cardInfo}>
                <View style={styles.titleRow}>
                  <Text style={styles.providerName} numberOfLines={1}>
                    {item.providerName}
                  </Text>
                  {item.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>Default</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.maskedAccount}>{item.maskedAccount}</Text>
                <Text style={styles.holderName}>{item.accountHolder}</Text>
              </View>
            </View>

            <View style={styles.cardActions}>
              {!item.isDefault ? (
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.actionBtn}
                  onPress={() => void handleSetDefault(item)}
                >
                  <Text style={styles.actionPrimaryText}>Đặt mặc định</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.actionBtn}>
                  <Text style={styles.actionMutedText}>Phương thức mặc định</Text>
                </View>
              )}

              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.actionBtn}
                onPress={() => handleRemove(item)}
              >
                <Text style={styles.actionDangerText}>Hủy liên kết</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="card-outline" size={32} color={COLORS.primary} />
            </View>
            <Text style={styles.emptyTitle}>Chưa có tài khoản liên kết</Text>
            <Text style={styles.emptySubtitle}>
              Liên kết ngân hàng nội địa hoặc ví điện tử để thanh toán đặt phòng chỉ với 1 chạm.
            </Text>
          </View>
        }
      />

      <View style={styles.footer}>
        <Button
          title="+ Link Bank / E-Wallet"
          onPress={() => navigation.navigate('AddPaymentMethod')}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: SPACING.xxl,
    flexGrow: 1,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  cardDefault: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  providerName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    flex: 1,
  },
  defaultBadge: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  defaultBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  maskedAccount: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 4,
    letterSpacing: 0.6,
  },
  holderName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionBtn: {
    paddingVertical: 4,
  },
  actionPrimaryText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.accent,
    fontWeight: '600',
  },
  actionMutedText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  actionDangerText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.error,
    fontWeight: '600',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl + 16,
    paddingHorizontal: SPACING.xl,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
  },
  footer: {
    paddingVertical: SPACING.md,
  },
});
