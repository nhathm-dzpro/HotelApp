import { TextStyle, ViewStyle } from 'react-native';
import { COLORS } from '../constants/colors';

export const colors = COLORS;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const spacing = SPACING;

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  sheet: 28,
  full: 999,
  pill: 999,
} as const;

export const borderRadius = BORDER_RADIUS;
export const RADII = BORDER_RADIUS;

export const TYPOGRAPHY: Record<string, TextStyle> = {
  display: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: COLORS.text,
  },
  h1: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: COLORS.text,
  },
  h2: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: COLORS.text,
  },
  h3: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    color: COLORS.text,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: COLORS.text,
  },
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: COLORS.text,
  },
  bodySmall: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  button: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
};

export const typography = TYPOGRAPHY;

export const SHADOWS: Record<'card' | 'subtle', ViewStyle> = {
  card: {
    shadowColor: '#172033',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  subtle: {
    shadowColor: '#172033',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
};

export const shadows = SHADOWS;

export const theme = {
  colors: COLORS,
  spacing: SPACING,
  borderRadius: BORDER_RADIUS,
  radii: BORDER_RADIUS,
  typography: TYPOGRAPHY,
  shadows: SHADOWS,
} as const;

export type AppTheme = typeof theme;
export { COLORS };
export default theme;
