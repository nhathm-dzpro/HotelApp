import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import axios from 'axios';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ApiResponse,
  CreatePaymentUrlResponse,
  VietQrPaymentInfo,
} from '@hotel-booking/shared';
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
    checkIn,
    checkOut,
    totalPrice,
    provider,
    providerLabel,
    paymentMethodId,
    maskedAccount,
    accountHolder,
    idempotencyKey,
  } = route.params;

  const fetchBookings = useBookingStore((s) => s.fetchBookings);
  const cancelBooking = useBookingStore((s) => s.cancelBooking);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const isLinkedAccount = Boolean(paymentMethodId);

  // VietQR auto-polling states
  const [vietQr, setVietQr] = useState<VietQrPaymentInfo | null>(null);
  const [vietQrError, setVietQrError] = useState<string | null>(null);
  const [copyToastVisible, setCopyToastVisible] = useState(false);

  // Linked 1-touch OTP payment states
  const [paymentData, setPaymentData] = useState<CreatePaymentUrlResponse | null>(null);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState<string | undefined>(undefined);

  const [initializing, setInitializing] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);

  const completedRef = useRef(false);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const copyToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (copyToastTimerRef.current) {
        clearTimeout(copyToastTimerRef.current);
      }
    };
  }, []);

  const handlePaymentSucceededNavigation = useCallback(
    (paidViaLabel: string, finalAmount: number, pendingApproval: boolean) => {
      if (completedRef.current) return;
      completedRef.current = true;
      stopPolling();

      const formattedRange = formatBookingDateRange(checkIn, checkOut, bookingType);
      void sendLocalBookingNotification({
        bookingCode,
        hotelName,
        checkIn: bookingType === 'HOURLY' ? formattedRange : checkIn,
        checkOut: bookingType === 'HOURLY' ? `${durationHours ?? 1} giờ` : checkOut,
      });
      void fetchBookings();
      void fetchNotifications();

      Alert.alert(
        'Chuyển tiền thành công!',
        pendingApproval
          ? 'Chuyển tiền thành công! Đang chờ khách sạn duyệt phòng.'
          : `Đơn ${bookingCode} tại ${hotelName} đã được xác nhận thanh toán.`,
      );

      navigation.replace('BookingConfirmed', {
        bookingId,
        bookingCode,
        hotelName,
        bookingType,
        durationHours,
        checkIn,
        checkOut,
        totalPrice: finalAmount,
        paymentLabel: paidViaLabel,
        pendingApproval,
      });
    },
    [
      bookingCode,
      bookingId,
      bookingType,
      checkIn,
      checkOut,
      durationHours,
      fetchBookings,
      fetchNotifications,
      hotelName,
      navigation,
      stopPolling,
    ],
  );

  const loadVietQr = useCallback(async () => {
    setInitializing(true);
    setVietQrError(null);
    try {
      const info = await paymentService.getVietQr(bookingId);
      setVietQr(info);
      const isAlreadyPaid =
        info.paymentStatus === 'PAID' || info.paymentStatus === 'SUCCEEDED';
      if (isAlreadyPaid) {
        handlePaymentSucceededNavigation(
          `VietQR (${info.bankName})`,
          info.amount,
          info.bookingStatus === 'pending',
        );
      }
    } catch (err) {
      setVietQrError(
        extractMsg(
          err,
          'Không thể tạo mã VietQR. Vui lòng kiểm tra cấu hình tài khoản ngân hàng của hệ thống.',
        ),
      );
    } finally {
      setInitializing(false);
    }
  }, [bookingId, handlePaymentSucceededNavigation]);

  // Initial load: Linked 1-touch vs VietQR dynamic QR
  useEffect(() => {
    let active = true;

    if (isLinkedAccount) {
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
    } else {
      void loadVietQr();
    }

    return () => {
      active = false;
    };
  }, [
    isLinkedAccount,
    bookingId,
    provider,
    paymentMethodId,
    idempotencyKey,
    navigation,
    loadVietQr,
  ]);

  // 15-minute countdown timer
  useEffect(() => {
    if (initializing || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [initializing, secondsLeft]);

  // Auto-Polling every 3 seconds: trigger immediately when paymentStatus === 'PAID'
  useEffect(() => {
    if (isLinkedAccount || initializing || !vietQr || completedRef.current) {
      return undefined;
    }

    const pollStatus = async () => {
      if (completedRef.current) return;
      try {
        const res = await paymentService.getBookingPaymentStatus(bookingId);
        const isPaid =
          res.paymentStatus === 'PAID' || res.paymentStatus === 'SUCCEEDED';

        if (isPaid) {
          handlePaymentSucceededNavigation(
            `VietQR (${vietQr.bankName})`,
            vietQr.amount,
            res.bookingStatus === 'pending',
          );
        } else if (res.bookingStatus === 'cancelled') {
          stopPolling();
          Alert.alert('Đơn đã bị hủy', 'Đơn đặt phòng này đã bị hủy.', [
            {
              text: 'Đóng',
              onPress: () => navigation.replace('MainTabs', { screen: 'MyBookings' }),
            },
          ]);
        }
      } catch {
        // Ignore transient network poll failures
      }
    };

    pollTimerRef.current = setInterval(() => {
      void pollStatus();
    }, 3000);

    return () => {
      stopPolling();
    };
  }, [
    isLinkedAccount,
    initializing,
    vietQr,
    bookingId,
    handlePaymentSucceededNavigation,
    stopPolling,
    navigation,
  ]);

  const handleCopyTransferInfo = async () => {
    if (!vietQr) return;
    const summaryText = `${vietQr.accountNumber} - ${vietQr.bankName} | Nội dung: ${vietQr.orderCode} | Số tiền: ${vietQr.amount}`;
    try {
      await Clipboard.setStringAsync(summaryText);
      setCopyToastVisible(true);
      if (copyToastTimerRef.current) clearTimeout(copyToastTimerRef.current);
      copyToastTimerRef.current = setTimeout(() => {
        setCopyToastVisible(false);
      }, 2200);
    } catch {
      Alert.alert('Sao chép thất bại', 'Không thể truy cập bộ nhớ tạm.');
    }
  };

  // Linked Account 1-Touch OTP confirm handler
  const handleConfirmLinkedOtp = async () => {
    if (!paymentData) return;
    if (secondsLeft <= 0) {
      Alert.alert('Hết thời gian thanh toán', 'Phiên giao dịch đã hết hạn 15 phút.');
      return;
    }
    if (!/^[0-9]{6}$/.test(otp.trim())) {
      setOtpError('Vui lòng nhập đủ 6 chữ số mã OTP xác thực.');
      return;
    }
    setOtpError(undefined);
    setSubmitting(true);
    try {
      const confirmed = await paymentService.confirmPayment({
        bookingId,
        paymentId: paymentData.paymentId,
        transactionRef: paymentData.transactionRef,
        otp: otp.trim(),
        success: true,
      });

      handlePaymentSucceededNavigation(
        confirmed.payment?.paymentMethod || providerLabel,
        confirmed.totalPrice,
        false,
      );
    } catch (err) {
      setOtpError(extractMsg(err, 'Xác nhận thanh toán thất bại.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPayment = () => {
    Alert.alert(
      'Hủy giao dịch thanh toán',
      'Nếu hủy thanh toán, đơn đặt phòng này sẽ bị hủy. Bạn có chắc chắn không?',
      [
        { text: 'Tiếp tục chờ', style: 'cancel' },
        {
          text: 'Hủy giao dịch',
          style: 'destructive',
          onPress: async () => {
            stopPolling();
            setCancelling(true);
            try {
              if (isLinkedAccount && paymentData) {
                await paymentService.confirmPayment({
                  bookingId,
                  paymentId: paymentData.paymentId,
                  transactionRef: paymentData.transactionRef,
                  success: false,
                });
              } else {
                await cancelBooking(bookingId);
              }
              void fetchBookings();
              void fetchNotifications();
            } catch {
              // Navigate cleanly
            } finally {
              setCancelling(false);
              navigation.replace('MainTabs', { screen: 'MyBookings' });
            }
          },
        },
      ],
    );
  };

  if (initializing) {
    return (
      <Loading
        message={isLinkedAccount ? 'Đang khởi tạo thanh toán...' : 'Đang tạo mã VietQR động...'}
      />
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.headerWrap}>
        <Header
          title={isLinkedAccount ? 'Thanh toán 1 chạm' : 'Thanh toán VietQR'}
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
                {isLinkedAccount
                  ? providerLabel
                  : vietQr
                    ? `VietQR · ${vietQr.bankName}`
                    : 'VietQR 24/7'}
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

          {isLinkedAccount ? (
            /* Linked Bank / E-Wallet 1-Touch OTP Flow */
            <>
              <View style={styles.card}>
                <Text style={styles.amountCaption}>
                  Số tiền thanh toán ({paymentData?.currency ?? 'VND'})
                </Text>
                <Text style={styles.amountValue}>
                  {formatCurrency(paymentData?.amount ?? totalPrice)}
                </Text>
                <View style={styles.divider} />
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Mã đơn</Text>
                  <Text style={styles.infoValue}>{bookingCode}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Khách sạn</Text>
                  <Text style={styles.infoValue} numberOfLines={1}>
                    {hotelName}
                  </Text>
                </View>
                {bookingType === 'HOURLY' ? (
                  <View style={styles.infoRowLast}>
                    <Text style={styles.infoLabel}>Loại đặt phòng</Text>
                    <Text style={styles.infoValue}>Theo giờ ({durationHours ?? 1} giờ)</Text>
                  </View>
                ) : null}
              </View>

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
            </>
          ) : vietQrError ? (
            /* VietQR Not Configured / Error State */
            <View style={[styles.card, styles.errorStateCard]}>
              <Ionicons name="alert-circle-outline" size={40} color={COLORS.error} />
              <Text style={styles.errorStateTitle}>Không thể hiển thị mã VietQR</Text>
              <Text style={styles.errorStateMessage}>{vietQrError}</Text>
              <Button
                title="Thử tải lại"
                variant="outline"
                onPress={() => void loadVietQr()}
                style={styles.retryBtn}
              />
            </View>
          ) : vietQr ? (
            /* Clean, Minimal Single VietQR Card with Top-Right Copy Icon */
            <View style={[styles.card, styles.qrCard]}>
              {/* Single compact rounded Copy icon at top-right inside QR card */}
              <TouchableOpacity
                activeOpacity={0.75}
                style={[styles.cardCopyIconBtn, copyToastVisible && styles.cardCopyIconBtnSuccess]}
                onPress={() => void handleCopyTransferInfo()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Sao chép thông tin chuyển khoản"
              >
                <Ionicons
                  name={copyToastVisible ? 'checkmark' : 'copy-outline'}
                  size={17}
                  color={copyToastVisible ? COLORS.success : COLORS.primary}
                />
              </TouchableOpacity>

              <Text style={styles.qrTitle}>Quét mã VietQR để thanh toán</Text>

              {copyToastVisible ? (
                <View style={styles.copyToastPill}>
                  <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                  <Text style={styles.copyToastText}>Đã sao chép thông tin chuyển khoản</Text>
                </View>
              ) : null}

              <View style={styles.qrFrame}>
                <Image
                  source={{ uri: vietQr.qrUrl }}
                  style={styles.vietQrImage}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.compactSummary}>
                <View style={styles.compactSummaryCol}>
                  <Text style={styles.compactLabel}>Số tiền</Text>
                  <Text style={styles.compactAmount}>{formatCurrency(vietQr.amount)}</Text>
                </View>
                <View style={styles.compactDivider} />
                <View style={styles.compactSummaryCol}>
                  <Text style={styles.compactLabel}>Nội dung CK</Text>
                  <Text style={styles.compactCode}>{vietQr.orderCode}</Text>
                </View>
              </View>

              <Text style={styles.qrHint}>
                Mở ứng dụng Ngân hàng quét mã trên. Hệ thống tự động xác nhận giao dịch ngay khi
                nhận tiền.
              </Text>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Bar */}
      <View style={styles.footer}>
        {isLinkedAccount ? (
          <>
            <Button
              title="Xác nhận thanh toán 1 chạm"
              onPress={handleConfirmLinkedOtp}
              loading={submitting}
              disabled={cancelling || secondsLeft <= 0}
            />
            <Button
              title="Hủy giao dịch"
              variant="outline"
              onPress={handleCancelPayment}
              loading={cancelling}
              disabled={submitting}
              style={styles.cancelBtn}
            />
          </>
        ) : (
          <>
            <View style={styles.waitingBar}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <View style={styles.waitingTextCol}>
                <Text style={styles.waitingTitle}>Đang chờ xác nhận thanh toán...</Text>
                <Text style={styles.waitingSub}>
                  Tự động kiểm tra mỗi 3 giây · Còn lại {formatCountdown(secondsLeft)}
                </Text>
              </View>
            </View>
            <Button
              title="Hủy giao dịch"
              variant="outline"
              onPress={handleCancelPayment}
              loading={cancelling}
              style={styles.cancelBtn}
            />
          </>
        )}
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
    color: COLORS.text,
  },
  qrCard: {
    alignItems: 'center',
    position: 'relative',
    paddingTop: SPACING.xl,
  },
  cardCopyIconBtn: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    width: 36,
    height: 36,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  cardCopyIconBtnSuccess: {
    backgroundColor: '#E8F7EF',
  },
  copyToastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F7EF',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.sm,
  },
  copyToastText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.success,
  },
  qrTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.md,
    textAlign: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  qrFrame: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  vietQrImage: {
    width: 268,
    height: 320,
  },
  compactSummary: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  compactSummaryCol: {
    flex: 1,
    alignItems: 'center',
  },
  compactDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  compactLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  compactAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  compactCode: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  qrHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  errorStateCard: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    gap: SPACING.sm,
  },
  errorStateTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  errorStateMessage: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    marginTop: SPACING.md,
    minWidth: 160,
  },
  footer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  waitingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
  },
  waitingTextCol: {
    flex: 1,
  },
  waitingTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.primary,
  },
  waitingSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cancelBtn: {
    borderColor: COLORS.error,
  },
});
