import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiResponse, CreatePaymentUrlResponse } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { Header } from '../components/Header';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { paymentService } from '../services/payment.service';
import { useBookingStore } from '../store/bookingStore';
import { useNotificationStore } from '../store/notificationStore';
import { sendLocalBookingNotification } from '../utils/notifications';
import { formatCurrency } from '../utils/formatCurrency';
import { formatBookingDateRange } from '../utils/formatDate';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentGateway'>;

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function extractMsg(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function PaymentGatewayScreen({ route, navigation }: Props) {
  const {
    bookingId,
    bookingCode,
    hotelName,
    bookingType,
    durationHours,
    totalPrice,
    provider,
    providerLabel,
    paymentMethodId,
    maskedAccount,
    accountHolder,
    idempotencyKey,
  } = route.params;

  const fetchBookings = useBookingStore((s) => s.fetchBookings);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [paymentData, setPaymentData] = useState<CreatePaymentUrlResponse | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  // OTP state for linked Bank / E-Wallet 1-touch payment
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | undefined>(undefined);

  const isLinkedAccount = Boolean(paymentMethodId || paymentData?.mode === 'linked_account');

  useEffect(() => {
    let active = true;
    paymentService
      .createPaymentUrl(
        {
          bookingId,
          provider,
          paymentMethodId,
          idempotencyKey,
        },
        idempotencyKey,
      )
      .then((res) => {
        if (!active) return;
        setPaymentData(res);
        const remaining = Math.floor((new Date(res.expiresAt).getTime() - Date.now()) / 1000);
        setSecondsLeft(Math.max(0, Math.min(15 * 60, remaining)));
      })
      .catch((err) => {
        if (!active) return;
        Alert.alert(
          'Không thể khởi tạo thanh toán',
          extractMsg(err, 'Vui lòng thử lại sau.'),
          [
            {
              text: 'Quay lại',
              onPress: () => navigation.replace('MainTabs', { screen: 'MyBookings' }),
            },
          ],
        );
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [bookingId, provider, paymentMethodId, idempotencyKey, navigation]);

  useEffect(() => {
    if (initializing || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [initializing, secondsLeft]);

  const qrImageUrl = useMemo(() => {
    const content = paymentData?.qrContent ?? `${provider}|${bookingCode}|${totalPrice}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(content)}`;
  }, [paymentData?.qrContent, provider, bookingCode, totalPrice]);

  const handleConfirmPayment = async () => {
    if (!paymentData) return;
    if (secondsLeft <= 0) {
      Alert.alert('Hết thời gian thanh toán', 'Phiên giao dịch đã hết hạn 15 phút.');
      return;
    }

    if (isLinkedAccount) {
      if (!/^[0-9]{6}$/.test(otp.trim())) {
        setOtpError('Vui lòng nhập đủ 6 chữ số mã OTP xác thực.');
        return;
      }
      setOtpError(undefined);
    }

    setSubmitting(true);
    try {
      const confirmed = await paymentService.confirmPayment({
        bookingId,
        paymentId: paymentData.paymentId,
        transactionRef: paymentData.transactionRef,
        otp: isLinkedAccount ? otp.trim() : undefined,
        success: true,
      });

      const resolvedHotelName = confirmed.hotelName || hotelName;
      const formattedRange = formatBookingDateRange(
        confirmed.checkIn,
        confirmed.checkOut,
        confirmed.bookingType,
      );
      void sendLocalBookingNotification({
        bookingCode: confirmed.bookingCode || bookingCode,
        hotelName: resolvedHotelName,
        checkIn: confirmed.bookingType === 'HOURLY' ? formattedRange : confirmed.checkIn,
        checkOut:
          confirmed.bookingType === 'HOURLY'
            ? `${confirmed.durationHours ?? durationHours ?? 1} giờ`
            : confirmed.checkOut,
      });
      void fetchBookings();
      void fetchNotifications();

      navigation.replace('BookingConfirmed', {
        bookingId: confirmed.id,
        bookingCode: confirmed.bookingCode || bookingCode,
        hotelName: resolvedHotelName,
        bookingType: confirmed.bookingType ?? bookingType,
        durationHours: confirmed.durationHours ?? durationHours,
        checkIn: confirmed.checkIn,
        checkOut: confirmed.checkOut,
        totalPrice: confirmed.totalPrice,
        paymentLabel: confirmed.payment?.paymentMethod || providerLabel,
      });
    } catch (err) {
      const msg = extractMsg(err, 'Xác nhận thanh toán thất bại.');
      if (isLinkedAccount) {
        setOtpError(msg);
      } else {
        Alert.alert('Thanh toán thất bại', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPayment = () => {
    Alert.alert(
      'Cancel Payment',
      'Nếu hủy thanh toán, đơn đặt phòng này sẽ bị hủy. Bạn có chắc chắn không?',
      [
        { text: 'Tiếp tục thanh toán', style: 'cancel' },
        {
          text: 'Hủy giao dịch',
          style: 'destructive',
          onPress: async () => {
            if (!paymentData) {
              navigation.replace('MainTabs', { screen: 'MyBookings' });
              return;
            }
            setCancelling(true);
            try {
              await paymentService.confirmPayment({
                bookingId,
                paymentId: paymentData.paymentId,
                transactionRef: paymentData.transactionRef,
                success: false,
              });
              void fetchBookings();
              void fetchNotifications();
            } catch {
              // Navigate back cleanly
            } finally {
              setCancelling(false);
              navigation.replace('MainTabs', { screen: 'MyBookings' });
            }
          },
        },
      ],
    );
  };

  const handleOpenExternalVnpay = async () => {
    if (!paymentData?.paymentUrl) return;
    const supported = await Linking.canOpenURL(paymentData.paymentUrl);
    if (supported) {
      await Linking.openURL(paymentData.paymentUrl);
    }
  };

  if (initializing) {
    return <Loading message="Đang khởi tạo cổng thanh toán..." />;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.headerWrap}>
        <Header
          title={isLinkedAccount ? '1-Touch Payment' : 'Payment Gateway'}
          onBack={handleCancelPayment}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Top Provider & Countdown Bar */}
          <View style={styles.statusStrip}>
            <View style={styles.providerBadge}>
              <Ionicons
                name={isLinkedAccount ? 'shield-checkmark-outline' : 'qr-code-outline'}
                size={15}
                color={COLORS.primary}
              />
              <Text style={styles.providerBadgeText} numberOfLines={1}>
                {providerLabel}
              </Text>
            </View>

            <View style={[styles.timerPill, secondsLeft < 180 && styles.timerPillUrgent]}>
              <Ionicons
                name="time-outline"
                size={15}
                color={secondsLeft < 180 ? COLORS.error : COLORS.primary}
              />
              <Text style={[styles.timerText, secondsLeft < 180 && styles.timerTextUrgent]}>
                {formatCountdown(secondsLeft)}
              </Text>
            </View>
          </View>

          {/* Amount & Order Summary Card */}
          <View style={styles.card}>
            <Text style={styles.amountCaption}>Total Amount ({paymentData?.currency ?? 'VND'})</Text>
            <Text style={styles.amountValue}>
              {formatCurrency(paymentData?.amount ?? totalPrice)}
            </Text>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Booking ID</Text>
              <Text style={styles.infoValue}>{bookingCode}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Hotel</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {hotelName}
              </Text>
            </View>
            {bookingType === 'HOURLY' ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Loại đặt phòng</Text>
                <Text style={styles.infoValue}>Theo giờ ({durationHours ?? 1} giờ)</Text>
              </View>
            ) : null}
            <View style={styles.infoRowLast}>
              <Text style={styles.infoLabel}>Transaction Ref</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {paymentData?.transactionRef ?? '—'}
              </Text>
            </View>
          </View>

          {isLinkedAccount ? (
            /* Linked Bank / E-Wallet 1-Touch OTP Card */
            <View style={styles.card}>
              <View style={styles.linkedHeader}>
                <View style={styles.linkedIconBox}>
                  <Ionicons name="card-outline" size={22} color={COLORS.primary} />
                </View>
                <View style={styles.linkedInfo}>
                  <Text style={styles.linkedName}>
                    {paymentData?.providerName ?? providerLabel}
                  </Text>
                  <Text style={styles.linkedAccount}>
                    {paymentData?.maskedAccount ?? maskedAccount} ·{' '}
                    {paymentData?.accountHolder ?? accountHolder}
                  </Text>
                </View>
              </View>

              <View style={styles.sandboxOtpBanner}>
                <Text style={styles.sandboxOtpText}>
                  Nhập mã OTP từ ngân hàng/ví để xác nhận thanh toán (Mã test Sandbox:{' '}
                  <Text style={styles.boldText}>123456</Text>)
                </Text>
              </View>

              <Input
                label="Mã xác thực OTP (6 chữ số)"
                leftIcon="key-outline"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={setOtp}
                error={otpError}
                placeholder="123456"
              />
            </View>
          ) : (
            /* QR Gateway Card + Sandbox Credentials */
            <>
              <View style={[styles.card, styles.qrCard]}>
                <Text style={styles.qrTitle}>Scan QR to Pay</Text>
                <View style={styles.qrFrame}>
                  <Image source={{ uri: qrImageUrl }} style={styles.qrImage} />
                </View>
                <Text style={styles.qrHint}>
                  Quét mã QR bằng ứng dụng ngân hàng / {provider === 'MOMO' ? 'MoMo' : 'VNPay'} hoặc
                  xác nhận mô phỏng Sandbox bên dưới.
                </Text>

                {paymentData?.mode === 'vnpay_sandbox' ? (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={styles.externalLinkBtn}
                    onPress={() => void handleOpenExternalVnpay()}
                  >
                    <Ionicons name="open-outline" size={16} color={COLORS.accent} />
                    <Text style={styles.externalLinkText}>Open VNPay Sandbox Web</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <View style={styles.sandboxBox}>
                <View style={styles.sandboxHeader}>
                  <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.sandboxTitle}>Sandbox Test Credentials</Text>
                </View>
                {provider === 'VNPAY' ? (
                  <View style={styles.sandboxLines}>
                    <Text style={styles.sandboxLine}>Bank: NCB • Card: 9704198526191432198</Text>
                    <Text style={styles.sandboxLine}>
                      Holder: NGUYEN VAN A • Issue: 07/15 • OTP: 123456
                    </Text>
                  </View>
                ) : (
                  <View style={styles.sandboxLines}>
                    <Text style={styles.sandboxLine}>MoMo Sandbox Wallet • Phone: 0901234567</Text>
                    <Text style={styles.sandboxLine}>PIN / OTP: 123456</Text>
                  </View>
                )}
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Action Buttons */}
      <View style={styles.footer}>
        <Button
          title={
            isLinkedAccount
              ? 'Confirm 1-Touch Payment'
              : 'Confirm Payment (Simulate Success)'
          }
          onPress={handleConfirmPayment}
          loading={submitting}
          disabled={cancelling || secondsLeft <= 0}
        />
        <Button
          title="Cancel Payment"
          variant="outline"
          onPress={handleCancelPayment}
          loading={cancelling}
          disabled={submitting}
          style={styles.cancelBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: SPACING.lg,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  statusStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  providerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    flexShrink: 1,
  },
  providerBadgeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
    flexShrink: 1,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  timerPillUrgent: {
    borderColor: COLORS.error,
    backgroundColor: '#FDECEC',
  },
  timerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
  },
  timerTextUrgent: {
    color: COLORS.error,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  amountCaption: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  amountValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    gap: SPACING.md,
  },
  infoRowLast: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.md,
  },
  infoLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  infoValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'right',
  },
  linkedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  linkedIconBox: {
    width: 44,
    height: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkedInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  linkedName: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  linkedAccount: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sandboxOtpBanner: {
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  sandboxOtpText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
  },
  qrCard: {
    alignItems: 'center',
  },
  qrTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  qrFrame: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  qrImage: {
    width: 196,
    height: 196,
  },
  qrHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  externalLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.md,
    paddingVertical: 6,
  },
  externalLinkText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.accent,
    fontWeight: '600',
  },
  sandboxBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
  },
  sandboxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sandboxTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
  },
  sandboxLines: {
    gap: 2,
  },
  sandboxLine: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  cancelBtn: {
    borderColor: COLORS.error,
  },
});
