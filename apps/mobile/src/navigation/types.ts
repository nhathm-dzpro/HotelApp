import { NavigatorScreenParams } from '@react-navigation/native';
import { PaymentProvider } from '@hotel-booking/shared';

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
  PaymentGateway: {
    bookingId: number;
    bookingCode: string;
    hotelName: string;
    roomType: string;
    checkIn: string;
    checkOut: string;
    totalPrice: number;
    provider: PaymentProvider;
  };
  BookingConfirmed: {
    bookingId: number;
    bookingCode: string;
    hotelName: string;
    checkIn: string;
    checkOut: string;
    totalPrice: number;
    paymentProvider?: PaymentProvider;
  };
  Favorites: undefined;
  Notifications: undefined;
};
