import { Platform } from 'react-native';

const DEFAULT_API_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api/v1'
    : 'http://localhost:3000/api/v1';

export const CONFIG = {
  API_URL: process.env.EXPO_PUBLIC_API_URL || DEFAULT_API_URL,
  REQUEST_TIMEOUT: 15000,
  STORAGE_KEYS: {
    ACCESS_TOKEN: '@hotel_booking/access_token',
    USER_DATA: '@hotel_booking/user_data',
  },
} as const;
