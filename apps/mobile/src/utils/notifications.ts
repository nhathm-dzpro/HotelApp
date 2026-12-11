import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export async function sendLocalBookingNotification(params: {
  bookingCode: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
}): Promise<void> {
  try {
    const granted = await ensureNotificationPermission();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Booking Confirmed!',
        body: `Đơn ${params.bookingCode} tại ${params.hotelName} (${params.checkIn} → ${params.checkOut}) đã được xác nhận.`,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Do not block booking flow if local notification fails on simulator
  }
}
