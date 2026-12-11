import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { COLORS } from '../constants/colors';

export function ProfileScreen() {
  const { user, logout } = useAuth();

  return (
    <ScreenWrapper>
      <Text style={styles.heading}>Tài khoản</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.fullName || 'Khách'}</Text>
        <Text style={styles.info}>Email: {user?.email || '—'}</Text>
        <Text style={styles.info}>Số điện thoại: {user?.phone || 'Chưa cập nhật'}</Text>
        <Text style={styles.info}>Vai trò: {user?.role || 'customer'}</Text>
      </View>

      <Button title="Đăng xuất" variant="danger" onPress={logout} />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    marginVertical: 12,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 8,
  },
  info: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
});
