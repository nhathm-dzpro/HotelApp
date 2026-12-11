import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Search: { city?: string; keyword?: string } | undefined;
  MyBookings: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  HotelDetail: { hotelId: number };
  Booking: { hotelId: number; roomId?: number };
  BookingConfirmed: {
    bookingId: number;
    bookingCode: string;
    hotelName: string;
    checkIn: string;
    checkOut: string;
    totalPrice: number;
  };
  Favorites: undefined;
  Notifications: undefined;
};
