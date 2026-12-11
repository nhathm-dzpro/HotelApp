import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 3000;
const API_PREFIX = '/api/v1';

/**
 * Tự động xác định Base URL của Backend từ Expo hostUri (LAN IP của máy dev),
 * giúp Expo Go trên điện thoại thật kết nối trực tiếp mà không cần sửa IP cứng khi đổi Wi-Fi.
 */
export function getBaseUrl(): string {
  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants.manifest2?.extra as { expoGo?: { debuggerHost?: string } } | undefined)?.expoGo
      ?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:${API_PORT}${API_PREFIX}`;
    }
  }

  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  const fallbackHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${fallbackHost}:${API_PORT}${API_PREFIX}`;
}

export const CONFIG = {
  API_URL: getBaseUrl(),
  REQUEST_TIMEOUT: 15000,
  STORAGE_KEYS: {
    ACCESS_TOKEN: 'hotel_booking_access_token',
    USER_DATA: 'hotel_booking_user_data',
  },
} as const;
