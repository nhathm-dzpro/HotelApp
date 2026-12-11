import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { COLORS } from '../constants/colors';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('customer@example.com');
  const [password, setPassword] = useState('123456');

  const handleLogin = async () => {
    try {
      await login({ email, password });
    } catch (err) {
      Alert.alert('Đăng nhập thất bại', (err as Error).message || 'Vui lòng kiểm tra lại thông tin');
    }
  };

  return (
    <ScreenWrapper style={styles.container}>
      <Text style={styles.title}>Chào mừng trở lại</Text>
      <Text style={styles.subtitle}>Đăng nhập để đặt phòng khách sạn dễ dàng</Text>

      <View style={styles.form}>
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="example@email.com"
        />
        <Input
          label="Mật khẩu"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Nhập mật khẩu"
        />
        <Button title="Đăng nhập" onPress={handleLogin} loading={isLoading} />
      </View>

      <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.linkBtn}>
        <Text style={styles.linkText}>Chưa có tài khoản? Đăng ký ngay</Text>
      </TouchableOpacity>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 15,
    color: COLORS.textSecondary,
    marginBottom: 24,
  },
  form: {
    marginBottom: 16,
  },
  linkBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  linkText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});
