import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type ProfileNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Profile'>,
  NativeStackNavigationProp<RootStackParamList>
>;

interface MenuItemConfig {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  isDanger?: boolean;
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileScreen() {
  const navigation = useNavigation<ProfileNavProp>();
  const { user, isUpdatingProfile, fetchProfile, updateProfile, logout } = useAuth();

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState<string | undefined>(undefined);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const openEditModal = () => {
    setFullName(user?.fullName ?? '');
    setPhone(user?.phone ?? '');
    setFormError(undefined);
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setFormError('Họ tên phải có ít nhất 2 ký tự.');
      return;
    }
    if (trimmedPhone && !/^[0-9+\-\s]{9,15}$/.test(trimmedPhone)) {
      setFormError('Số điện thoại không hợp lệ (9–15 chữ số).');
      return;
    }

    setFormError(undefined);
    try {
      await updateProfile({
        fullName: trimmedName,
        phone: trimmedPhone,
      });
      setEditModalVisible(false);
      Alert.alert('Thành công', 'Thông tin cá nhân đã được cập nhật.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Cập nhật hồ sơ thất bại.';
      setFormError(message);
    }
  };

  const handleComingSoon = (title: string) => {
    Alert.alert(title, 'Tính năng đang được phát triển trong giai đoạn tiếp theo.');
  };

  const handleLogout = () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => {
          void logout();
        },
      },
    ]);
  };

  const menuItems: MenuItemConfig[] = [
    {
      key: 'bookings',
      label: 'My Bookings',
      icon: 'calendar-outline',
      onPress: () => navigation.navigate('MyBookings'),
    },
    {
      key: 'favorites',
      label: 'Favorites',
      icon: 'heart-outline',
      onPress: () => navigation.navigate('Favorites'),
    },
    {
      key: 'payments',
      label: 'Payment Methods',
      icon: 'card-outline',
      onPress: () => navigation.navigate('PaymentMethods'),
    },
    {
      key: 'password',
      label: 'Change Password',
      icon: 'lock-closed-outline',
      onPress: () => handleComingSoon('Change Password'),
    },
    {
      key: 'notifications',
      label: 'Notifications',
      icon: 'notifications-outline',
      onPress: () => navigation.navigate('Notifications'),
    },
    {
      key: 'help',
      label: 'Help & Support',
      icon: 'help-circle-outline',
      onPress: () => handleComingSoon('Help & Support'),
    },
    {
      key: 'logout',
      label: 'Log Out',
      icon: 'log-out-outline',
      onPress: handleLogout,
      isDanger: true,
    },
  ];

  return (
    <ScreenWrapper>
      <Header
        title="Profile"
        rightIcon="settings-outline"
        onRightPress={() => handleComingSoon('Settings')}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
          </View>

          <Text style={styles.userName}>{user?.fullName || 'Guest User'}</Text>
          <Text style={styles.userEmail}>{user?.email || '—'}</Text>
          {user?.phone ? <Text style={styles.userPhone}>{user.phone}</Text> : null}

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.editButton}
            onPress={openEditModal}
          >
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.menuCard}>
          {menuItems.map((item, index) => {
            const isLast = index === menuItems.length - 1;
            const tintColor = item.isDanger ? COLORS.error : COLORS.text;
            const iconColor = item.isDanger ? COLORS.error : COLORS.textSecondary;

            return (
              <TouchableOpacity
                key={item.key}
                activeOpacity={0.7}
                style={[styles.menuRow, !isLast && styles.menuRowBorder]}
                onPress={item.onPress}
              >
                <View style={styles.menuLeft}>
                  <Ionicons name={item.icon} size={20} color={iconColor} />
                  <Text style={[styles.menuLabel, { color: tintColor }]}>{item.label}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={item.isDanger ? COLORS.error : COLORS.placeholder}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Edit Profile Bottom-Sheet Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                disabled={isUpdatingProfile}
              >
                <Ionicons name="close" size={22} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {formError ? <Text style={styles.errorBanner}>{formError}</Text> : null}

            <Input
              label="Full Name"
              leftIcon="person-outline"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nguyen Van A"
            />
            <Input
              label="Phone Number"
              leftIcon="call-outline"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="0901234567"
            />

            <View style={styles.emailReadOnly}>
              <Text style={styles.emailReadOnlyLabel}>Email</Text>
              <Text style={styles.emailReadOnlyValue}>{user?.email || '—'}</Text>
            </View>

            <Button
              title="Save Changes"
              onPress={handleSaveProfile}
              loading={isUpdatingProfile}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: SPACING.xxl,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  avatar: {
    width: 86,
    height: 86,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    borderWidth: 2,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    ...SHADOWS.subtle,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.primary,
  },
  userName: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  userEmail: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userPhone: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  editButton: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  editButtonText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  menuCard: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  menuLabel: {
    ...TYPOGRAPHY.bodyMedium,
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
    paddingBottom: SPACING.xxxl,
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
  errorBanner: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.error,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  emailReadOnly: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.xl,
  },
  emailReadOnlyLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  emailReadOnlyValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});
