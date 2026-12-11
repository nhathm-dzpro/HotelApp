import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Input } from './Input';
import { Button } from './Button';
import { BORDER_RADIUS, COLORS, SHADOWS, SPACING, TYPOGRAPHY } from '../theme/theme';

interface ReviewModalProps {
  visible: boolean;
  hotelName: string;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => void;
}

export function ReviewModal({
  visible,
  hotelName,
  loading = false,
  onClose,
  onSubmit,
}: ReviewModalProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (visible) {
      setRating(5);
      setComment('');
      setError(undefined);
    }
  }, [visible]);

  const handleSubmit = () => {
    const trimmed = comment.trim();
    if (trimmed.length < 3) {
      setError('Vui lòng nhập nhận xét tối thiểu 3 ký tự.');
      return;
    }
    setError(undefined);
    onSubmit(rating, trimmed);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Write a Review</Text>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <Ionicons name="close" size={22} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <Text style={styles.hotelName} numberOfLines={2}>
            {hotelName}
          </Text>

          <Text style={styles.starPrompt}>Tap to rate your stay</Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                activeOpacity={0.75}
                onPress={() => setRating(star)}
                style={styles.starBtn}
              >
                <Ionicons
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={34}
                  color={star <= rating ? COLORS.star : COLORS.placeholder}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Input
            label="Your Comment"
            multiline
            numberOfLines={4}
            value={comment}
            onChangeText={setComment}
            error={error}
            placeholder="Chia sẻ trải nghiệm của bạn về phòng, dịch vụ và vị trí..."
          />

          <Button
            title="Submit Review"
            onPress={handleSubmit}
            loading={loading}
            style={styles.submitBtn}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 32, 51, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.sheet,
    borderTopRightRadius: BORDER_RADIUS.sheet,
    padding: SPACING.xxl,
    paddingBottom: SPACING.xxxl,
    ...SHADOWS.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.text,
  },
  hotelName: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  starPrompt: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  starBtn: {
    padding: 4,
  },
  submitBtn: {
    marginTop: SPACING.sm,
  },
});
