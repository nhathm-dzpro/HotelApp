import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { useFavoriteStore } from '../store/favoriteStore';
import { useNotificationStore } from '../store/notificationStore';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'DeleteAccount'>;

const DELETE_REASONS = [
  'Không còn nhu cầu sử dụng ứng dụng',
  'Muốn đăng ký bằng địa chỉ email khác',
  'Lo ngại về quyền riêng tư dữ liệu',
  'Lý do khác',
];

const DANGER_RED = '#DC2626';

export function DeleteAccountScreen({ navigation }: Props) {
  const { deleteAccount, isUpdatingProfile } = useAuth();
  const clearFavorites = useFavoriteStore((s) => s.clearFavorites);
  const clearNotifications = useNotificationStore((s) => s.clearNotifications);

  const [selectedReason, setSelectedReason] = useState<string>(DELETE_REASONS[0]);
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirmAndDelete = () => {
    setErrorMessage(null);
    if (!password) {
      setErrorMessage('Vui lòng nhập mật khẩu hiện tại để xác nhận xóa tài khoản.');
      return;
    }

    Alert.alert(
      'Xác nhận xóa vĩnh viễn',
      'Hành động này không thể hoàn tác. Bạn sẽ mất toàn bộ quyền truy cập vào tài khoản này ngay lập tức.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa vĩnh viễn',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteAccount({
                password,
                reason: selectedReason,
              });
              clearFavorites();
              clearNotifications();
              Alert.alert(
                'Tài khoản đã được xóa',
                'Tài khoản của bạn đã bị vô hiệu hóa và ẩn danh an toàn.',
              );
            } catch (err) {
              setErrorMessage(err instanceof Error ? err.message : 'Xóa tài khoản thất bại.');
            }
          },
        },
      ],
    );
  };

  return (
    <ScreenWrapper>
      <Header title="Delete Account" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Danger Warning Card */}
          <View style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <Ionicons name="warning-outline" size={22} color={DANGER_RED} />
              <Text style={styles.warningTitle}>Cảnh báo — Hành động không thể hoàn tác</Text>
            </View>
            <Text style={styles.warningItem}>
              • Bạn sẽ mất vĩnh viễn quyền đăng nhập vào tài khoản hiện tại.
            </Text>
            <Text style={styles.warningItem}>
              • Toàn bộ ngân hàng và ví điện tử đã liên kết sẽ bị vô hiệu hóa ngay lập tức.
            </Text>
            <Text style={styles.warningItem}>
              • Không thể xóa nếu bạn đang có đơn đặt phòng chưa hoàn tất hoặc chưa hủy.
            </Text>
            <Text style={styles.warningItem}>
              • Thông tin email và số điện thoại sẽ được ẩn danh an toàn; lịch sử giao dịch được bảo
              toàn theo quy định tài chính.
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <Text style={styles.sectionLabel}>Lý do xóa tài khoản (tùy chọn)</Text>
            <View style={styles.reasonList}>
              {DELETE_REASONS.map((reason) => {
                const isSelected = selectedReason === reason;
                return (
                  <TouchableOpacity
                    key={reason}
                    activeOpacity={0.8}
                    style={[styles.reasonRow, isSelected && styles.reasonRowSelected]}
                    onPress={() => setSelectedReason(reason)}
                  >
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? COLORS.primary : COLORS.placeholder}
                    />
                    <Text style={styles.reasonText}>{reason}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {errorMessage ? <Text style={styles.errorBanner}>{errorMessage}</Text> : null}

            <Input
              label="Xác nhận mật khẩu hiện tại"
              leftIcon="lock-closed-outline"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              placeholder="Nhập mật khẩu hiện tại của bạn"
            />

            <Button
              title="Xác nhận xóa vĩnh viễn"
              variant="danger"
              onPress={confirmAndDelete}
              loading={isUpdatingProfile}
              style={styles.deleteBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xxxl,
  },
  warningCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    gap: 6,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 4,
  },
  warningTitle: {
    ...TYPOGRAPHY.h3,
    color: DANGER_RED,
    flex: 1,
  },
  warningItem: {
    ...TYPOGRAPHY.caption,
    color: '#7F1D1D',
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sectionLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  reasonList: {
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  reasonRowSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.secondary,
  },
  reasonText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    flex: 1,
  },
  errorBanner: {
    ...TYPOGRAPHY.bodySmall,
    color: DANGER_RED,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  deleteBtn: {
    backgroundColor: DANGER_RED,
    marginTop: SPACING.xs,
  },
});
