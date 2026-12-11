export const COLORS = {
  primary: '#123D7A',
  secondary: '#E8EEFF',
  background: '#F5F7FC',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#172033',
  textSecondary: '#5B677D',
  accent: '#3975C6',
  border: '#E4E9F2',
  placeholder: '#8994A8',
  success: '#16A36A',
  error: '#E54848',
  danger: '#E54848',
  warning: '#F59E0B',
  star: '#F59E0B',
  white: '#FFFFFF',
  overlay: 'rgba(18, 61, 122, 0.42)',
} as const;

export type AppColors = typeof COLORS;
