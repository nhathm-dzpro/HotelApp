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
  Booking: { roomId: number; roomType: string; price: number };
  BookingConfirmed: {
    bookingId: number;
    hotelName: string;
    checkIn: string;
    checkOut: string;
    totalPrice: number;
  };
};
