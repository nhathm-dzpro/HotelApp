import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 3000;
const API_PREFIX = '/api/v1';
const PRODUCTION_API_URL = 'https://hotelapp-rd5n.onrender.com/api/v1';

/**
 * Xác định Base URL của Backend:
 * - Bản build production / preview (!__DEV__): luôn dùng EXPO_PUBLIC_API_URL hoặc PRODUCTION_API_URL.
 * - Bản dev (__DEV__): nếu EXPO_PUBLIC_API_URL là HTTPS thì ưu tiên dùng luôn;
 *   ngược lại tự lấy LAN IP từ Expo hostUri để test local trên Expo Go.
 */
export function getBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (!__DEV__) {
    return envUrl || PRODUCTION_API_URL;
  }

  if (envUrl && envUrl.startsWith('https://')) {
    return envUrl;
  }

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

  if (envUrl) {
    return envUrl;
  }

  const fallbackHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${fallbackHost}:${API_PORT}${API_PREFIX}`;
}

export const CONFIG = {
  API_URL: getBaseUrl(),
  REQUEST_TIMEOUT: 30000,
  STORAGE_KEYS: {
    ACCESS_TOKEN: 'hotel_booking_access_token',
    USER_DATA: 'hotel_booking_user_data',
  },
} as const;
