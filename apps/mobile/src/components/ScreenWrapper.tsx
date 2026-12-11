import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../theme/theme';

interface ScreenWrapperProps extends ViewProps {
  children: React.ReactNode;
  noPadding?: boolean;
}

export function ScreenWrapper({
  children,
  noPadding = false,
  style,
  ...rest
}: ScreenWrapperProps) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <View style={[styles.container, noPadding && styles.noPadding, style]} {...rest}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  noPadding: {
    paddingHorizontal: 0,
  },
});
