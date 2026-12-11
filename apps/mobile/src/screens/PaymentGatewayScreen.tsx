import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CreatePaymentUrlResponse } from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { Loading } from '../components/Loading';
import { paymentService } from '../services/payment.service';
import { useBookingStore } from '../store/bookingStore';
import { useNotificationStore } from '../store/notificationStore';
import { sendLocalBookingNotification } from '../utils/notifications';
import { formatCurrency } from '../utils/formatCurrency';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentGateway'>;

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PaymentGatewayScreen({ route, navigation }: Props) {
  const { bookingId, bookingCode, hotelName, checkIn, checkOut, totalPrice, provider } =
    route.params;

  const fetchBookings = useBookingStore((s) => s.fetchBookings);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [paymentData, setPaymentData] = useState<CreatePaymentUrlResponse | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const providerLabel = provider === 'MOMO' ? 'MoMo Wallet' : 'VNPay QR / E-Wallet';

  useEffect(() => {
    let active = true;
    paymentService
      .createPaymentUrl({ bookingId, provider })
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
          err instanceof Error ? err.message : 'Vui lòng thử lại sau.',
          [{ text: 'Quay lại', onPress: () => navigation.replace('MainTabs', { screen: 'MyBookings' }) }],
        );
      })
      .finally(() => {
        if (active) setInitializing(false);
      });

    return () => {
      active = false;
    };
  }, [bookingId, provider, navigation]);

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

  const handleConfirmSuccess = async () => {
    if (!paymentData) return;
    if (secondsLeft <= 0) {
      Alert.alert('Hết thời gian thanh toán', 'Phiên giao dịch đã hết hạn 15 phút.');
      return;
    }

    setSubmitting(true);
    try {
      const confirmed = await paymentService.confirmPayment({
        bookingId,
        transactionRef: paymentData.transactionRef,
        success: true,
      });

      const resolvedHotelName = confirmed.hotelName || hotelName;
      void sendLocalBookingNotification({
        bookingCode: confirmed.bookingCode || bookingCode,
        hotelName: resolvedHotelName,
        checkIn: confirmed.checkIn,
        checkOut: confirmed.checkOut,
      });
      void fetchBookings();
      void fetchNotifications();

      navigation.replace('BookingConfirmed', {
        bookingId: confirmed.id,
        bookingCode: confirmed.bookingCode || bookingCode,
        hotelName: resolvedHotelName,
        checkIn: confirmed.checkIn,
        checkOut: confirmed.checkOut,
        totalPrice: confirmed.totalPrice,
        paymentProvider: provider,
      });
    } catch (err) {
      Alert.alert(
        'Xác nhận thanh toán thất bại',
        err instanceof Error ? err.message : 'Vui lòng thử lại.',
      );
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
                transactionRef: paymentData.transactionRef,
                success: false,
              });
              void fetchBookings();
              void fetchNotifications();
            } catch {
              // Navigate back cleanly even if already cancelled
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
        <Header title="Payment Gateway" onBack={handleCancelPayment} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Provider & Countdown Bar */}
        <View style={styles.statusStrip}>
          <View style={styles.providerBadge}>
            <Ionicons
              name={provider === 'MOMO' ? 'wallet-outline' : 'qr-code-outline'}
              size={15}
              color={COLORS.primary}
            />
            <Text style={styles.providerBadgeText}>{providerLabel}</Text>
          </View>

          <View style={[styles.timerPill, secondsLeft < 180 && styles.timerPillUrgent]}>
            <Ionicons
              name="time-outline"
              size={15}
              color={secondsLeft < 180 ? COLORS.error : COLORS.primary}
            />
            <Text
              style={[styles.timerText, secondsLeft < 180 && styles.timerTextUrgent]}
            >
              {formatCountdown(secondsLeft)}
            </Text>
          </View>
        </View>

        {/* Amount & Order Summary Card */}
        <View style={styles.card}>
          <Text style={styles.amountCaption}>Total Amount</Text>
          <Text style={styles.amountValue}>{formatCurrency(paymentData?.amount ?? totalPrice)}</Text>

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
          <View style={styles.infoRowLast}>
            <Text style={styles.infoLabel}>Transaction Ref</Text>
            <Text style={styles.infoValue} numberOfLines={1}>
              {paymentData?.transactionRef ?? '—'}
            </Text>
          </View>
        </View>

        {/* QR Code Card */}
        <View style={[styles.card, styles.qrCard]}>
          <Text style={styles.qrTitle}>Scan QR to Pay</Text>
          <View style={styles.qrFrame}>
            <Image source={{ uri: qrImageUrl }} style={styles.qrImage} />
          </View>
          <Text style={styles.qrHint}>
            Quét mã QR bằng ứng dụng ngân hàng / {provider === 'MOMO' ? 'MoMo' : 'VNPay'} hoặc xác
            nhận mô phỏng Sandbox bên dưới.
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

        {/* Sandbox Test Card Credentials */}
        <View style={styles.sandboxBox}>
          <View style={styles.sandboxHeader}>
            <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.primary} />
            <Text style={styles.sandboxTitle}>Sandbox Test Credentials</Text>
          </View>
          {provider === 'VNPAY' ? (
            <View style={styles.sandboxLines}>
              <Text style={styles.sandboxLine}>Bank: NCB • Card: 9704198526191432198</Text>
              <Text style={styles.sandboxLine}>Holder: NGUYEN VAN A • Issue: 07/15 • OTP: 123456</Text>
            </View>
          ) : (
            <View style={styles.sandboxLines}>
              <Text style={styles.sandboxLine}>MoMo Sandbox Wallet • Phone: 0901234567</Text>
              <Text style={styles.sandboxLine}>PIN / OTP: 123456</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Buttons */}
      <View style={styles.footer}>
        <Button
          title="Confirm Payment (Simulate Success)"
          onPress={handleConfirmSuccess}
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
  },
  providerBadgeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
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
