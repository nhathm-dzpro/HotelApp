import React, { useEffect } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { useAuth } from '../hooks/useAuth';
import { COLORS, RADII, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = BottomTabScreenProps<MainTabParamList, 'Profile'>;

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

export function ProfileScreen({ navigation }: Props) {
  const { user, fetchProfile, logout } = useAuth();

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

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
      onPress: () => handleComingSoon('Favorites'),
    },
    {
      key: 'payments',
      label: 'Payment Methods',
      icon: 'card-outline',
      onPress: () => handleComingSoon('Payment Methods'),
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
      onPress: () => handleComingSoon('Notifications'),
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

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.editButton}
            onPress={() => handleComingSoon('Edit Profile')}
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
    borderRadius: RADII.pill,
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
  editButton: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
  },
  editButtonText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '600',
  },
  menuCard: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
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
});
