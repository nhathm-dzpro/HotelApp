import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { ScreenWrapper } from '../components/ScreenWrapper';
import { Header } from '../components/Header';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'TermsPolicies'>;
type PolicyTab = 'terms' | 'privacy';

const TERMS_SECTIONS = [
  {
    title: '1. Quy định đặt phòng & xác nhận lưu trú',
    body: 'Khách hàng cam kết cung cấp chính xác thông tin người lưu trú, số lượng khách và ngày nhận/trả phòng. Đơn đặt phòng chỉ có hiệu lực sau khi hệ thống xác nhận thanh toán thành công và cấp mã đơn (#HBxxxxxx).',
  },
  {
    title: '2. Chính sách hủy phòng & hoàn tiền',
    body: 'Khách hàng có thể hủy các đơn ở trạng thái Chờ xác nhận hoặc Đã xác nhận trước thời điểm nhận phòng. Với đơn đã thanh toán thành công, số tiền hoàn được xử lý tự động về đúng tài khoản/ví gốc và đảm bảo không vượt quá tổng giá trị đã thanh toán.',
  },
  {
    title: '3. Quy định thanh toán trực tuyến',
    body: 'Mọi giao dịch qua VNPay, MoMo hoặc ngân hàng liên kết đều được bảo vệ bằng khóa chống trùng lặp (Idempotency-Key) và ghi nhận lịch sử kiểm toán đầy đủ. Giá phòng hiển thị bằng đơn vị VND đã bao gồm thông tin rõ ràng trước khi xác nhận.',
  },
  {
    title: '4. Trách nhiệm tài khoản & đánh giá',
    body: 'Người dùng có trách nhiệm bảo mật mật khẩu đăng nhập và mã OTP. Nội dung đánh giá khách sạn phải trung thực, dựa trên kỳ nghỉ thực tế và không chứa ngôn từ vi phạm thuần phong mỹ tục.',
  },
];

const PRIVACY_SECTIONS = [
  {
    title: '1. Dữ liệu cá nhân được thu thập',
    body: 'HotelBooking chỉ thu thập thông tin cần thiết để phục vụ việc đặt phòng và hỗ trợ khách hàng gồm: Họ và tên, địa chỉ Email, Số điện thoại và lịch sử đặt phòng/đánh giá.',
  },
  {
    title: '2. Bảo mật tài khoản ngân hàng & ví điện tử',
    body: 'Khi liên kết ngân hàng nội địa hoặc ví điện tử, hệ thống áp dụng chuẩn Tokenization: chỉ lưu mã token liên kết và 4 số cuối tài khoản (**** xxxx). Số tài khoản đầy đủ, CCCD và mã OTP không bao giờ được lưu trữ trên máy chủ.',
  },
  {
    title: '3. Mục đích sử dụng & bảo vệ thông tin',
    body: 'Thông tin của bạn được mã hóa mật khẩu một chiều (bcrypt), xác thực phiên bằng JWT lưu an toàn trong SecureStore và chỉ được dùng để xác nhận đặt phòng, xử lý hoàn tiền và gửi thông báo liên quan đến đơn hàng.',
  },
  {
    title: '4. Quyền chỉnh sửa & xóa tài khoản',
    body: 'Bạn có toàn quyền cập nhật thông tin cá nhân, đổi mật khẩu hoặc yêu cầu xóa tài khoản bất cứ lúc nào. Khi xóa tài khoản, dữ liệu định danh cá nhân (email, SĐT) sẽ được ẩn danh hóa an toàn trong khi vẫn tuân thủ lưu trữ hóa đơn tài chính theo quy định.',
  },
];

export function TermsPoliciesScreen({ navigation }: Props) {
  const [activeTab, setActiveTab] = useState<PolicyTab>('terms');
  const sections = activeTab === 'terms' ? TERMS_SECTIONS : PRIVACY_SECTIONS;

  return (
    <ScreenWrapper>
      <Header title="Terms & Policies" onBack={() => navigation.goBack()} />

      {/* 2-Tab Switcher */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.tabBtn, activeTab === 'terms' && styles.tabBtnActive]}
          onPress={() => setActiveTab('terms')}
        >
          <Text style={[styles.tabText, activeTab === 'terms' && styles.tabTextActive]}>
            Điều khoản sử dụng
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.tabBtn, activeTab === 'privacy' && styles.tabBtnActive]}
          onPress={() => setActiveTab('privacy')}
        >
          <Text style={[styles.tabText, activeTab === 'privacy' && styles.tabTextActive]}>
            Chính sách bảo mật
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.card}>
          <Text style={styles.updatedAt}>Cập nhật lần cuối: Tháng 12, 2026</Text>

          {sections.map((sec, idx) => (
            <View
              key={sec.title}
              style={[styles.section, idx < sections.length - 1 && styles.sectionDivider]}
            >
              <Text style={styles.sectionTitle}>{sec.title}</Text>
              <Text style={styles.sectionBody}>{sec.body}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  tabBtn: {
    flex: 1,
    height: 40,
    borderRadius: BORDER_RADIUS.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    paddingBottom: SPACING.xxxl,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  updatedAt: {
    ...TYPOGRAPHY.caption,
    color: COLORS.placeholder,
    marginBottom: SPACING.md,
  },
  section: {
    paddingVertical: SPACING.md,
  },
  sectionDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 15,
    color: COLORS.text,
    marginBottom: 6,
  },
  sectionBody: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },
});
