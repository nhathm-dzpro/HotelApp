import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthStackParamList } from '../navigation/types';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import { authService } from '../services/auth.service';
import { BORDER_RADIUS, COLORS, RADII, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;
type RegisterStep = 1 | 2;
type KycSide = 'front' | 'back';

interface PickedKycImage {
  uri: string;
  base64: string;
  mimeType?: string;
}

const RESORT_BANNER_URL =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1000&q=80';

const DEFAULT_PICKER_DOB = new Date(2000, 0, 1);

function formatDobDisplay(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

function formatDobIso(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function evaluateDobDate(dob: Date | null): {
  isoDate: string | null;
  age: number | null;
  error: string | null;
} {
  if (!dob || Number.isNaN(dob.getTime())) {
    return { isoDate: null, age: null, error: null };
  }

  const year = dob.getFullYear();
  const month = dob.getMonth() + 1;
  const day = dob.getDate();

  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return { isoDate: null, age: null, error: 'Ngày sinh không hợp lệ' };
  }

  const now = new Date();
  let age = now.getFullYear() - year;
  const currentMonth = now.getMonth() + 1;
  const currentDay = now.getDate();
  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }

  if (age < 0 || age > 130) {
    return { isoDate: null, age: null, error: 'Ngày sinh không hợp lệ' };
  }

  const isoDate = formatDobIso(dob);
  if (age < 18) {
    return {
      isoDate,
      age,
      error: 'Bạn phải đủ 18 tuổi trở lên để đăng ký tài khoản',
    };
  }

  return { isoDate, age, error: null };
}

interface Step1Errors {
  fullName?: string;
  email?: string;
  phone?: string;
  dob?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterScreen({ navigation }: Props) {
  const { register, isLoading } = useAuth();

  const [step, setStep] = useState<RegisterStep>(1);

  // Step 1 fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dobDate, setDobDate] = useState<Date | null>(null);
  const [showDobPicker, setShowDobPicker] = useState(false);
  const [iosDraftDob, setIosDraftDob] = useState<Date>(DEFAULT_PICKER_DOB);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Step 2 eKYC fields
  const [cccdNumber, setCccdNumber] = useState('');
  const [frontImage, setFrontImage] = useState<PickedKycImage | null>(null);
  const [backImage, setBackImage] = useState<PickedKycImage | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [step1Errors, setStep1Errors] = useState<Step1Errors>({});

  const dobResult = useMemo(() => evaluateDobDate(dobDate), [dobDate]);

  const clearFieldError = (field: keyof Step1Errors) => {
    setStep1Errors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const openDobPicker = () => {
    setIosDraftDob(dobDate && !Number.isNaN(dobDate.getTime()) ? dobDate : DEFAULT_PICKER_DOB);
    setShowDobPicker(true);
  };

  const handleAndroidDobChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDobPicker(false);
    if (event.type !== 'dismissed' && selectedDate && !Number.isNaN(selectedDate.getTime())) {
      const normalized = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
      );
      setDobDate(normalized);
      clearFieldError('dob');
    }
  };

  const handleIosDobConfirm = () => {
    if (!Number.isNaN(iosDraftDob.getTime())) {
      const normalized = new Date(
        iosDraftDob.getFullYear(),
        iosDraftDob.getMonth(),
        iosDraftDob.getDate(),
      );
      setDobDate(normalized);
      clearFieldError('dob');
    }
    setShowDobPicker(false);
  };

  const confirmPasswordError = useMemo(() => {
    if (step1Errors.confirmPassword) return step1Errors.confirmPassword;
    if (!confirmPassword) return undefined;
    if (confirmPassword !== password) return 'Xác nhận mật khẩu không khớp';
    return undefined;
  }, [password, confirmPassword, step1Errors.confirmPassword]);

  const canSubmitStep2 = Boolean(frontImage && backImage && !submitting && !isLoading);

  const validateStep1 = (): boolean => {
    const errors: Step1Errors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      errors.fullName = 'Họ tên phải có ít nhất 2 ký tự.';
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Vui lòng nhập địa chỉ email hợp lệ.';
    }
    if (trimmedPhone && !/^[0-9+\-\s]{9,15}$/.test(trimmedPhone)) {
      errors.phone = 'Số điện thoại không hợp lệ (9–15 chữ số).';
    }
    if (!dobDate || Number.isNaN(dobDate.getTime()) || !dobResult.isoDate) {
      errors.dob = 'Vui lòng chọn ngày sinh của bạn.';
    } else if (dobResult.error) {
      errors.dob = dobResult.error;
    } else if ((dobResult.age ?? 0) < 18) {
      errors.dob = 'Bạn phải đủ 18 tuổi trở lên để đăng ký tài khoản.';
    }
    if (password.length < 6) {
      errors.password = 'Mật khẩu phải có ít nhất 6 ký tự.';
    }
    if (!confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận mật khẩu.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Xác nhận mật khẩu không khớp.';
    }

    setStep1Errors(errors);
    const firstError = Object.values(errors).find(Boolean);
    if (firstError) {
      setErrorMessage(firstError);
      Alert.alert('Thông tin chưa hợp lệ', firstError);
      return false;
    }

    setErrorMessage(null);
    return true;
  };

  const handleGoStep2 = () => {
    if (!validateStep1()) return;
    setStep(2);
  };

  const pickImageFromSource = async (side: KycSide, source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Cần quyền Camera', 'Vui lòng cấp quyền Camera để chụp ảnh CCCD.');
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Cần quyền Thư viện', 'Vui lòng cấp quyền truy cập Thư viện ảnh.');
          return;
        }
      }

      const pickerOptions: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 10],
        quality: 0.65,
        base64: true,
      };

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(pickerOptions)
          : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      if (!asset.base64) {
        Alert.alert('Không đọc được ảnh', 'Vui lòng thử chọn lại ảnh khác.');
        return;
      }

      const picked: PickedKycImage = {
        uri: asset.uri,
        base64: asset.base64,
        mimeType: asset.mimeType ?? 'image/jpeg',
      };

      if (side === 'front') {
        setFrontImage(picked);
      } else {
        setBackImage(picked);
      }
      setErrorMessage(null);
    } catch {
      Alert.alert('Lỗi chọn ảnh', 'Không thể mở Camera hoặc Thư viện ảnh trên thiết bị này.');
    }
  };

  const handlePressKycCard = (side: KycSide) => {
    const title = side === 'front' ? 'Ảnh CCCD Mặt trước' : 'Ảnh CCCD Mặt sau';
    Alert.alert(title, 'Chọn nguồn tải ảnh CCCD để định danh eKYC', [
      {
        text: 'Chụp ảnh bằng Camera',
        onPress: () => void pickImageFromSource(side, 'camera'),
      },
      {
        text: 'Chọn từ Thư viện ảnh',
        onPress: () => void pickImageFromSource(side, 'library'),
      },
      { text: 'Hủy', style: 'cancel' },
    ]);
  };

  const handleCompleteRegister = async () => {
    setErrorMessage(null);
    if (!dobResult.isoDate || (dobResult.age ?? 0) < 18) {
      setErrorMessage('Bạn phải đủ 18 tuổi trở lên để đăng ký tài khoản.');
      return;
    }
    if (!frontImage || !backImage) {
      setErrorMessage('Vui lòng tải lên đầy đủ ảnh CCCD mặt trước và mặt sau.');
      return;
    }
    const trimmedCccd = cccdNumber.trim();
    if (trimmedCccd && !/^[0-9]{12}$/.test(trimmedCccd)) {
      setErrorMessage('Số CCCD (nếu nhập) phải gồm đúng 12 chữ số.');
      return;
    }

    setSubmitting(true);
    try {
      const [frontRes, backRes] = await Promise.all([
        authService.uploadKyc({
          side: 'front',
          imageBase64: frontImage.base64,
          mimeType: frontImage.mimeType,
        }),
        authService.uploadKyc({
          side: 'back',
          imageBase64: backImage.base64,
          mimeType: backImage.mimeType,
        }),
      ]);

      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        dateOfBirth: dobResult.isoDate,
        cccdNumber: trimmedCccd || undefined,
        cccdFrontUrl: frontRes.url,
        cccdBackUrl: backRes.url,
      });

      Alert.alert(
        'Xác thực eKYC thành công!',
        'Tài khoản của bạn đã được xác thực độ tuổi (18+) và định danh CCCD.',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Đăng ký thất bại';
      setErrorMessage(message);
      Alert.alert('Đăng ký thất bại', message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderKycUploadBox = (
    side: KycSide,
    title: string,
    subtitle: string,
    picked: PickedKycImage | null,
  ) => (
    <View style={styles.kycBlock}>
      <View style={styles.kycLabelRow}>
        <Text style={styles.kycLabel}>{title}</Text>
        {picked ? (
          <View style={styles.kycDonePill}>
            <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
            <Text style={styles.kycDoneText}>Đã tải lên</Text>
          </View>
        ) : null}
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.kycFrame, picked ? styles.kycFrameFilled : styles.kycFrameEmpty]}
        onPress={() => handlePressKycCard(side)}
      >
        {picked ? (
          <>
            <Image source={{ uri: picked.uri }} style={styles.kycPreview} resizeMode="cover" />
            <View style={styles.kycRetakeBadge}>
              <Ionicons name="camera-outline" size={14} color={COLORS.white} />
              <Text style={styles.kycRetakeText}>Chụp / Chọn lại</Text>
            </View>
          </>
        ) : (
          <View style={styles.kycPlaceholder}>
            <View style={styles.kycIconCircle}>
              <Ionicons name="card-outline" size={24} color={COLORS.primary} />
            </View>
            <Text style={styles.kycPlaceholderTitle}>{title}</Text>
            <Text style={styles.kycPlaceholderSub}>{subtitle}</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          showsVerticalScrollIndicator={false}
        >
          <ImageBackground
            source={{ uri: RESORT_BANNER_URL }}
            style={styles.banner}
            resizeMode="cover"
          >
            <View style={styles.bannerOverlay}>
              <TouchableOpacity
                onPress={() => (step === 2 ? setStep(1) : navigation.goBack())}
                style={styles.backBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="arrow-back" size={22} color={COLORS.white} />
              </TouchableOpacity>
              <Text style={styles.brandTitle}>HotelBooking</Text>
              <Text style={styles.brandSubtitle}>Your perfect stay awaits</Text>
            </View>
          </ImageBackground>

          <View style={styles.sheet}>
            {/* Step Progress Indicator */}
            <View style={styles.stepHeader}>
              <Text style={styles.stepBadge}>Step {step}/2</Text>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: step === 1 ? '50%' : '100%' }]}
                />
              </View>
            </View>

            <Text style={styles.title}>
              {step === 1 ? 'Thông tin cá nhân' : 'Định danh CCCD (eKYC)'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 1
                ? 'Nhập thông tin & xác thực độ tuổi từ 18+ để tiếp tục'
                : 'Tải lên 2 mặt CCCD để hoàn tất xác thực tài khoản'}
            </Text>

            {errorMessage ? <Text style={styles.errorBanner}>{errorMessage}</Text> : null}

            {step === 1 ? (
              <View style={styles.form}>
                <Input
                  label="Họ và tên *"
                  leftIcon="person-outline"
                  value={fullName}
                  onChangeText={(t) => {
                    setFullName(t);
                    clearFieldError('fullName');
                  }}
                  placeholder="Nguyen Van A"
                  error={step1Errors.fullName}
                />
                <Input
                  label="Email *"
                  leftIcon="mail-outline"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    clearFieldError('email');
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="example@email.com"
                  error={step1Errors.email}
                />
                <Input
                  label="Số điện thoại"
                  leftIcon="call-outline"
                  value={phone}
                  onChangeText={(t) => {
                    setPhone(t);
                    clearFieldError('phone');
                  }}
                  keyboardType="phone-pad"
                  placeholder="0901234567 (tùy chọn)"
                  error={step1Errors.phone}
                />
                {/* Date of Birth Picker Field */}
                <View style={styles.dobContainer}>
                  <Text style={styles.dobLabel}>Ngày sinh</Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[
                      styles.dobField,
                      dobResult.error || step1Errors.dob ? styles.dobFieldError : null,
                    ]}
                    onPress={openDobPicker}
                  >
                    <Text
                      style={[
                        styles.dobValueText,
                        !dobDate && styles.dobPlaceholderText,
                      ]}
                    >
                      {dobDate ? formatDobDisplay(dobDate) : 'Chọn ngày sinh'}
                    </Text>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color={dobDate ? COLORS.primary : COLORS.placeholder}
                    />
                  </TouchableOpacity>
                  {dobResult.error || step1Errors.dob ? (
                    <Text style={styles.dobErrorText}>{dobResult.error || step1Errors.dob}</Text>
                  ) : null}
                </View>

                <Input
                  label="Mật khẩu *"
                  leftIcon="lock-closed-outline"
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    clearFieldError('password');
                  }}
                  secureTextEntry
                  placeholder="Tối thiểu 6 ký tự"
                  error={step1Errors.password}
                />
                <Input
                  label="Xác nhận mật khẩu *"
                  leftIcon="shield-checkmark-outline"
                  value={confirmPassword}
                  onChangeText={(t) => {
                    setConfirmPassword(t);
                    clearFieldError('confirmPassword');
                  }}
                  secureTextEntry
                  placeholder="Nhập lại mật khẩu"
                  error={confirmPasswordError}
                />

                <Button
                  title="Tiếp tục"
                  onPress={handleGoStep2}
                  disabled={submitting || isLoading}
                  style={styles.submitBtn}
                />
              </View>
            ) : (
              <View style={styles.form}>
                <Input
                  label="Số CCCD (tùy chọn)"
                  leftIcon="id-card-outline"
                  value={cccdNumber}
                  onChangeText={(t) => setCccdNumber(t.replace(/\D/g, '').slice(0, 12))}
                  keyboardType="number-pad"
                  maxLength={12}
                  placeholder="12 chữ số trên thẻ CCCD"
                />

                {renderKycUploadBox(
                  'front',
                  'Ảnh CCCD Mặt trước *',
                  'Chạm để chụp hoặc chọn ảnh mặt trước',
                  frontImage,
                )}

                {renderKycUploadBox(
                  'back',
                  'Ảnh CCCD Mặt sau *',
                  'Chạm để chụp hoặc chọn ảnh mặt sau',
                  backImage,
                )}

                <View style={styles.step2Actions}>
                  <Button
                    title="Quay lại"
                    variant="outline"
                    onPress={() => setStep(1)}
                    disabled={submitting || isLoading}
                    style={styles.backActionBtn}
                  />
                  <Button
                    title="Hoàn tất đăng ký"
                    onPress={handleCompleteRegister}
                    loading={submitting || isLoading}
                    disabled={!canSubmitStep2}
                    style={styles.completeActionBtn}
                  />
                </View>
              </View>
            )}

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.footerLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Android Native Date Picker */}
      {showDobPicker && Platform.OS === 'android' ? (
        <DateTimePicker
          value={dobDate ?? DEFAULT_PICKER_DOB}
          mode="date"
          display="default"
          maximumDate={new Date()}
          onChange={handleAndroidDobChange}
        />
      ) : null}

      {/* iOS Date Picker Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={showDobPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowDobPicker(false)}
        >
          <View style={styles.pickerBackdrop}>
            <View style={styles.pickerSheet}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity
                  onPress={() => setShowDobPicker(false)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.pickerCancelText}>Hủy</Text>
                </TouchableOpacity>
                <Text style={styles.pickerTitle}>Chọn ngày sinh</Text>
                <TouchableOpacity
                  onPress={handleIosDobConfirm}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.pickerDoneText}>Xong</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={iosDraftDob}
                mode="date"
                display="spinner"
                maximumDate={new Date()}
                onChange={(_event, selectedDate) => {
                  if (selectedDate) setIosDraftDob(selectedDate);
                }}
                locale="vi-VN"
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: COLORS.surface,
  },
  banner: {
    height: 190,
    width: '100%',
  },
  bannerOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
  backBtn: {
    position: 'absolute',
    top: 48,
    left: SPACING.lg,
    width: 38,
    height: 38,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.white,
    letterSpacing: -0.3,
  },
  brandSubtitle: {
    marginTop: 4,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  sheet: {
    flex: 1,
    marginTop: -28,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.sheet,
    borderTopRightRadius: RADII.sheet,
    paddingHorizontal: SPACING.xxl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  stepBadge: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.full,
  },
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.text,
  },
  subtitle: {
    ...TYPOGRAPHY.bodySmall,
    marginTop: SPACING.xs,
    marginBottom: SPACING.lg,
    color: COLORS.textSecondary,
  },
  errorBanner: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.error,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  form: {
    marginBottom: SPACING.lg,
  },
  dobContainer: {
    marginBottom: SPACING.md,
  },
  dobLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  dobField: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
  },
  dobFieldError: {
    borderColor: COLORS.error,
  },
  dobValueText: {
    fontSize: 15,
    color: COLORS.text,
  },
  dobPlaceholderText: {
    color: COLORS.placeholder,
  },
  dobErrorText: {
    ...TYPOGRAPHY.caption,
    marginTop: 4,
    color: COLORS.error,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.45)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.sheet,
    borderTopRightRadius: BORDER_RADIUS.sheet,
    paddingBottom: SPACING.xxl,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
  },
  pickerCancelText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  pickerDoneText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '700',
  },
  kycBlock: {
    marginBottom: SPACING.lg,
  },
  kycLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  kycLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.text,
  },
  kycDonePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F7EF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  kycDoneText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.success,
  },
  kycFrame: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.background,
    position: 'relative',
  },
  kycFrameEmpty: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kycFrameFilled: {
    borderWidth: 1.5,
    borderColor: COLORS.success,
  },
  kycPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  kycIconCircle: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  kycPlaceholderTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.text,
  },
  kycPlaceholderSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  kycPreview: {
    width: '100%',
    height: '100%',
  },
  kycRetakeBadge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(18, 61, 122, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
  },
  kycRetakeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.white,
  },
  step2Actions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },
  backActionBtn: {
    flex: 0.9,
  },
  completeActionBtn: {
    flex: 1.5,
  },
  submitBtn: {
    marginTop: SPACING.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  footerText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  footerLink: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.accent,
    fontWeight: '700',
  },
});
