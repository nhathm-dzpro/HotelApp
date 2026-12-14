import React, { useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'HelpSupport'>;

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_LIST: FaqItem[] = [
  {
    id: 'booking',
    question: 'Làm sao để kiểm tra phòng trống và đặt phòng?',
    answer:
      'Chọn khách sạn mong muốn tại màn hình Home hoặc Search, xem danh sách loại phòng ở tab Rooms và nhấn "Book Now". Hệ thống tự động kiểm tra quỹ phòng trống theo thời gian thực cho khoảng ngày Check-in / Check-out bạn chọn.',
  },
  {
    id: 'payment',
    question: 'Ứng dụng hỗ trợ những phương thức thanh toán nào?',
    answer:
      'Bạn có thể thanh toán trực tiếp qua VNPay QR, MoMo QR hoặc liên kết trước Ngân hàng nội địa (Vietcombank, Techcombank, MB Bank, BIDV, ACB, TPBank) và Ví điện tử (MoMo, ZaloPay, VNPay) để thanh toán 1 chạm kèm xác thực OTP.',
  },
  {
    id: 'cancel-refund',
    question: 'Chính sách hủy phòng và hoàn tiền hoạt động ra sao?',
    answer:
      'Với các đơn đặt phòng ở trạng thái Upcoming (Chờ xác nhận / Đã xác nhận), bạn có thể mở chi tiết đơn trong mục Bookings và chọn "Cancel Booking". Nếu đơn đã thanh toán thành công, hệ thống tự động tạo yêu cầu hoàn tiền về đúng phương thức thanh toán ban đầu.',
  },
  {
    id: 'link-bank',
    question: 'Thông tin ngân hàng / ví liên kết có được bảo mật không?',
    answer:
      'Hoàn toàn an toàn. Hệ thống áp dụng cơ chế Tokenization, chỉ lưu token do ngân hàng/ví cấp sau bước xác thực OTP và 4 số cuối tài khoản (**** xxxx), tuyệt đối không lưu số tài khoản đầy đủ, CCCD hay mã CVV.',
  },
  {
    id: 'review',
    question: 'Khi nào tôi có thể viết đánh giá khách sạn?',
    answer:
      'Sau khi đơn đặt phòng chuyển sang trạng thái Completed (Hoàn thành), nút "Write a Review" sẽ xuất hiện trong chi tiết đơn tại tab Bookings để bạn chấm điểm 1–5 sao và chia sẻ trải nghiệm.',
  },
  {
    id: 'account',
    question: 'Tôi có thể đổi mật khẩu hoặc xóa tài khoản ở đâu?',
    answer:
      'Truy cập mục Profile → Bảo mật tài khoản để đổi mật khẩu bất cứ lúc nào hoặc yêu cầu xóa/ẩn danh tài khoản khi không còn đơn đặt phòng đang hoạt động.',
  },
];

export function HelpSupportScreen({ navigation }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(FAQ_LIST[0].id);

  const handleOpenLink = async (url: string, fallbackTitle: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(fallbackTitle, 'Thiết bị hiện không hỗ trợ mở liên kết này.');
      }
    } catch {
      Alert.alert(fallbackTitle, 'Không thể mở ứng dụng liên hệ.');
    }
  };

  return (
    <ScreenWrapper>
      <Header title="Help & Support" onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Quick Contact Card */}
        <Text style={styles.sectionTitle}>Kênh liên hệ nhanh</Text>
        <View style={styles.contactCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.contactRow, styles.rowBorder]}
            onPress={() => void handleOpenLink('tel:19006868', 'Hotline')}
          >
            <View style={styles.contactIconBox}>
              <Ionicons name="call-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>Hotline hỗ trợ 24/7</Text>
              <Text style={styles.contactValue}>1900 6868</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.placeholder} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            style={[styles.contactRow, styles.rowBorder]}
            onPress={() =>
              void handleOpenLink(
                'mailto:support@hotelbooking.vn?subject=Ho%20tro%20dat%20phong',
                'Email hỗ trợ',
              )
            }
          >
            <View style={styles.contactIconBox}>
              <Ionicons name="mail-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>Email chăm sóc khách hàng</Text>
              <Text style={styles.contactValue}>support@hotelbooking.vn</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.placeholder} />
          </TouchableOpacity>

          <View style={styles.contactRow}>
            <View style={styles.contactIconBox}>
              <Ionicons name="time-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>Khung giờ làm việc</Text>
              <Text style={styles.contactSub}>08:00 – 22:00 (Thứ 2 – Chủ Nhật, kể cả ngày lễ)</Text>
            </View>
          </View>
        </View>

        {/* FAQ Accordion */}
        <Text style={[styles.sectionTitle, styles.faqHeading]}>Câu hỏi thường gặp (FAQ)</Text>
        <View style={styles.faqCard}>
          {FAQ_LIST.map((item, index) => {
            const isExpanded = expandedId === item.id;
            const isLast = index === FAQ_LIST.length - 1;

            return (
              <View key={item.id} style={!isLast ? styles.rowBorder : undefined}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.faqHeader}
                  onPress={() => setExpandedId(isExpanded ? null : item.id)}
                >
                  <Text style={styles.faqQuestion}>{item.question}</Text>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={18}
                    color={isExpanded ? COLORS.primary : COLORS.placeholder}
                  />
                </TouchableOpacity>
                {isExpanded ? (
                  <View style={styles.faqBody}>
                    <Text style={styles.faqAnswer}>{item.answer}</Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: SPACING.xxxl,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.text,
    marginBottom: SPACING.sm + 2,
  },
  faqHeading: {
    marginTop: SPACING.xl,
  },
  contactCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    gap: SPACING.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  contactIconBox: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  contactValue: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  contactSub: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.text,
    marginTop: 2,
  },
  faqCard: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    gap: SPACING.md,
  },
  faqQuestion: {
    ...TYPOGRAPHY.bodyMedium,
    fontWeight: '600',
    color: COLORS.text,
    flex: 1,
  },
  faqBody: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md + 2,
  },
  faqAnswer: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },
});
