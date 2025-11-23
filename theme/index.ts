import { MD3LightTheme } from 'react-native-paper';

// Color constants for the app
export const colors = {
  primary: '#FF6B2C', // Bright but soft orange for CTAs
  primaryDark: '#E55A1F', // Slightly darker orange for pressed state
  secondary: '#A36CFF', // Soft lavender/purple for chips
  background: '#F7F8FB', // Light background
  card: '#FFFFFF', // Card backgrounds
  textPrimary: '#161616', // Primary text
  textSecondary: '#6A6A6A', // Secondary text
  success: '#2BBE5B',
  info: '#2F80ED',
  warning: '#F2A33A',
  error: '#F44336',
  borderSubtle: 'rgba(0,0,0,0.06)', // Subtle borders
};

// Spacing tokens
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

// Radius tokens
export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
};

// TypeScript type for theme
export type AppTheme = typeof MD3LightTheme & {
  colors: typeof MD3LightTheme.colors & typeof colors;
  spacing: typeof space;
  radius: typeof radius;
};

export const appTheme: AppTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...colors,
  },
  spacing: space,
  radius: radius,
};

