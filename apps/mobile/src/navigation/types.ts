import { NavigatorScreenParams } from '@react-navigation/native';
import { BookingType } from '@hotel-booking/shared';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Search: { city?: string; keyword?: string; bookingType?: BookingType } | undefined;
  MyBookings: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  HotelDetail: { hotelId: number };
  Booking: { hotelId: number; roomId?: number; bookingType?: BookingType };
  PaymentGateway: {
    bookingId: number;
    bookingCode: string;
    hotelName: string;
    roomType: string;
    bookingType?: BookingType;
    durationHours?: number | null;
    checkIn: string;
    checkOut: string;
    totalPrice: number;
    provider: string;
    providerLabel: string;
    paymentMethodId?: number;
    maskedAccount?: string;
    accountHolder?: string;
    idempotencyKey: string;
  };
  BookingConfirmed: {
    bookingId: number;
    bookingCode: string;
    hotelName: string;
    bookingType?: BookingType;
    durationHours?: number | null;
    checkIn: string;
    checkOut: string;
    totalPrice: number;
    paymentLabel?: string;
    pendingApproval?: boolean;
  };
  Favorites: undefined;
  Notifications: undefined;
  PaymentMethods: undefined;
  AddPaymentMethod: undefined;
  ChangePassword: undefined;
  DeleteAccount: undefined;
  HelpSupport: undefined;
  TermsPolicies: undefined;
};
