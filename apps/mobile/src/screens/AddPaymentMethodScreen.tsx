import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
import {
  ApiResponse,
  BANK_PROVIDERS,
  EWALLET_PROVIDERS,
  InitiateLinkPaymentMethodResponse,
  PaymentMethodType,
} from '@hotel-booking/shared';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { paymentMethodService } from '../services/paymentMethod.service';
import { usePaymentMethodStore } from '../store/paymentMethodStore';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'AddPaymentMethod'>;

function extractMsg(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiResponse>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function AddPaymentMethodScreen({ navigation }: Props) {
  const addMethodLocal = usePaymentMethodStore((s) => s.addMethodLocal);

  // Step 1 state
  const [step, setStep] = useState<1 | 2>(1);
  const [type, setType] = useState<PaymentMethodType>('BANK');
  const [providerCode, setProviderCode] = useState<string>('VCB');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [nationalId, setNationalId] = useState('');

  // Step 2 (OTP) state
  const [session, setSession] = useState<InitiateLinkPaymentMethodResponse | null>(null);
  const [otp, setOtp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const providers = type === 'BANK' ? BANK_PROVIDERS : EWALLET_PROVIDERS;

  const handleSwitchType = (nextType: PaymentMethodType) => {
    setType(nextType);
    setProviderCode(nextType === 'BANK' ? BANK_PROVIDERS[0].code : EWALLET_PROVIDERS[0].code);
    setErrorMessage(null);
  };

  const handleInitiateLink = async () => {
    setErrorMessage(null);
    const digitsAccount = accountNumber.replace(/\D/g, '');
    const trimmedHolder = accountHolder.trim();
    const digitsNationalId = nationalId.replace(/\D/g, '');

    if (digitsAccount.length < 6 || digitsAccount.length > 20) {
      setErrorMessage('Số tài khoản / SĐT ví phải gồm 6–20 chữ số.');
      return;
    }
    if (trimmedHolder.length < 2) {
      setErrorMessage('Vui lòng nhập họ tên chủ tài khoản.');
      return;
    }
    if (type === 'BANK' && (digitsNationalId.length < 9 || digitsNationalId.length > 12)) {
      setErrorMessage('Vui lòng nhập số CCCD/CMND hợp lệ (9–12 chữ số).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await paymentMethodService.initiateLink({
        type,
        providerCode: providerCode as
          | 'VCB'
          | 'TCB'
          | 'MB'
          | 'BIDV'
          | 'ACB'
          | 'MOMO'
          | 'ZALOPAY'
          | 'VNPAY',
        accountNumber: digitsAccount,
        accountHolder: trimmedHolder,
        nationalId: type === 'BANK' ? digitsNationalId : '',
      });
      setSession(res);
      setOtp('');
      setStep(2);
    } catch (err) {
      setErrorMessage(extractMsg(err, 'Không thể gửi yêu cầu liên kết.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!session) return;
    setErrorMessage(null);

    if (!/^[0-9]{6}$/.test(otp.trim())) {
      setErrorMessage('Mã OTP phải gồm đúng 6 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      const linked = await paymentMethodService.verifyLink({
        sessionId: session.sessionId,
        otp: otp.trim(),
      });
      addMethodLocal(linked);
      Alert.alert(
        'Liên kết thành công',
        `${linked.providerName} (${linked.maskedAccount}) đã được thêm vào ví thanh toán của bạn.`,
        [{ text: 'Xong', onPress: () => navigation.goBack() }],
      );
    } catch (err) {
      setErrorMessage(extractMsg(err, 'Xác thực OTP thất bại.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper>
      <Header
        title={step === 1 ? 'Link Bank / E-Wallet' : 'Verify Bank OTP'}
        onBack={() => {
          if (step === 2) {
            setStep(1);
            setErrorMessage(null);
          } else {
            navigation.goBack();
          }
        }}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Step Progress Indicator */}
          <View style={styles.stepIndicator}>
            <View style={styles.stepPillActive}>
              <Text style={styles.stepPillTextActive}>1. Thông tin tài khoản</Text>
            </View>
            <View style={[styles.stepPill, step === 2 && styles.stepPillActive]}>
              <Text style={[styles.stepPillText, step === 2 && styles.stepPillTextActive]}>
                2. Xác thực OTP
              </Text>
            </View>
          </View>

          {errorMessage ? <Text style={styles.errorBanner}>{errorMessage}</Text> : null}

          {step === 1 ? (
            <>
              {/* Segmented Type Tabs */}
              <View style={styles.segmentedBar}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.segmentBtn, type === 'BANK' && styles.segmentBtnActive]}
                  onPress={() => handleSwitchType('BANK')}
                >
                  <Ionicons
                    name="business-outline"
                    size={16}
                    color={type === 'BANK' ? COLORS.white : COLORS.textSecondary}
                  />
                  <Text style={[styles.segmentText, type === 'BANK' && styles.segmentTextActive]}>
                    Ngân hàng nội địa
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[styles.segmentBtn, type === 'EWALLET' && styles.segmentBtnActive]}
                  onPress={() => handleSwitchType('EWALLET')}
                >
                  <Ionicons
                    name="wallet-outline"
                    size={16}
                    color={type === 'EWALLET' ? COLORS.white : COLORS.textSecondary}
                  />
                  <Text
                    style={[styles.segmentText, type === 'EWALLET' && styles.segmentTextActive]}
                  >
                    Ví điện tử
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Provider Selector Chips */}
              <Text style={styles.sectionLabel}>
                {type === 'BANK' ? 'Chọn ngân hàng' : 'Chọn ví điện tử'}
              </Text>
              <View style={styles.providerGrid}>
                {providers.map((item) => {
                  const selected = providerCode === item.code;
                  return (
                    <TouchableOpacity
                      key={item.code}
                      activeOpacity={0.85}
                      style={[styles.providerChip, selected && styles.providerChipSelected]}
                      onPress={() => setProviderCode(item.code)}
                    >
                      <Text
                        style={[
                          styles.providerChipCode,
                          selected && styles.providerChipCodeSelected,
                        ]}
                      >
                        {item.code}
                      </Text>
                      <Text
                        style={[
                          styles.providerChipName,
                          selected && styles.providerChipNameSelected,
                        ]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Account Details Form */}
              <View style={styles.formCard}>
                <Input
                  label={type === 'BANK' ? 'Số tài khoản ngân hàng' : 'Số điện thoại ví'}
                  leftIcon={type === 'BANK' ? 'card-outline' : 'call-outline'}
                  keyboardType="number-pad"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  placeholder={type === 'BANK' ? 'VD: 0123456789' : 'VD: 0901234567'}
                />

                <Input
                  label="Tên chủ tài khoản (không dấu)"
                  leftIcon="person-outline"
                  autoCapitalize="characters"
                  value={accountHolder}
                  onChangeText={setAccountHolder}
                  placeholder="NGUYEN VAN A"
                />

                {type === 'BANK' ? (
                  <Input
                    label="Số CCCD / CMND"
                    leftIcon="id-card-outline"
                    keyboardType="number-pad"
                    value={nationalId}
                    onChangeText={setNationalId}
                    placeholder="079099001234"
                  />
                ) : null}

                <View style={styles.securityNotice}>
                  <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.securityNoticeText}>
                    Hệ thống sử dụng mã hóa Tokenization, chỉ lưu 4 số cuối tài khoản (**** xxxx)
                    và không lưu thông tin bảo mật thẻ.
                  </Text>
                </View>

                <Button
                  title="Tiếp tục xác thực OTP"
                  onPress={handleInitiateLink}
                  loading={submitting}
                />
              </View>
            </>
          ) : (
            <View style={styles.otpCard}>
              <View style={styles.otpIconCircle}>
                <Ionicons name="lock-closed-outline" size={28} color={COLORS.primary} />
              </View>

              <Text style={styles.otpTitle}>Nhập mã xác thực OTP</Text>
              <Text style={styles.otpSubtitle}>
                Mã OTP 6 chữ số đã được gửi từ{' '}
                <Text style={styles.boldText}>{session?.providerName}</Text> cho tài khoản{' '}
                <Text style={styles.boldText}>{session?.maskedAccount}</Text> (
                {session?.accountHolder}).
              </Text>

              <View style={styles.sandboxHintBox}>
                <Text style={styles.sandboxHintText}>
                  Mã OTP test Sandbox: <Text style={styles.boldText}>{session?.sandboxOtpHint ?? '123456'}</Text>
                </Text>
              </View>

              <Input
                label="Mã OTP (6 chữ số)"
                leftIcon="key-outline"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={setOtp}
                placeholder="123456"
              />

              <Button
                title="Xác nhận liên kết"
                onPress={handleVerifyOtp}
                loading={submitting}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xxxl,
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  stepPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  stepPillActive: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
  },
  stepPillText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  stepPillTextActive: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
  },
  errorBanner: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.error,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: BORDER_RADIUS.sm + 2,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segmentText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  sectionLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  providerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  providerChip: {
    width: '31%',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
  },
  providerChipSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: COLORS.secondary,
  },
  providerChipCode: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.text,
  },
  providerChipCodeSelected: {
    color: COLORS.primary,
  },
  providerChipName: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  providerChipNameSelected: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  securityNoticeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    flex: 1,
    lineHeight: 17,
  },
  otpCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  otpIconCircle: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  otpTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
    textAlign: 'center',
  },
  otpSubtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
    lineHeight: 20,
  },
  boldText: {
    fontWeight: '700',
    color: COLORS.text,
  },
  sandboxHintBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
    alignItems: 'center',
  },
  sandboxHintText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
  },
});
