/**
 * Char Dham Yatra — Design System (neo-brutalism)
 * Bold borders, hard shadows, bright blocks. Auth screens keep their own look.
 */

export { NEO, brutalShadow, brutalCardBase } from './neoBrutal';

import { NEO } from './neoBrutal';

export const colors = {
  primary: NEO.forest,
  primaryDark: NEO.ink,
  primaryHover: NEO.forest,
  primaryMuted: NEO.mint,
  primarySubtle: NEO.bg,

  saffron: NEO.saffron,
  saffronLight: NEO.bgAlt,
  saffronMuted: NEO.bgAlt,
  saffronSubtle: NEO.bg,

  secondary: NEO.textSub,
  secondaryMuted: NEO.lavender,

  neutral: {
    50: NEO.bg,
    100: NEO.bgAlt,
    200: NEO.mint,
    300: NEO.sky,
    400: NEO.textHint,
    500: NEO.textSub,
    600: NEO.textSub,
    700: NEO.text,
    800: NEO.ink,
    900: NEO.ink,
  },

  success: NEO.forest,
  successMuted: NEO.mint,
  warning: NEO.saffron,
  warningMuted: NEO.bgAlt,
  error: NEO.coral,
  errorMuted: '#FFD4D4',
  info: NEO.sky,
  infoMuted: NEO.sky,

  background: NEO.bg,
  surface: NEO.white,
  border: NEO.ink,
  borderFocus: NEO.ink,

  overlay: 'rgba(10, 10, 10, 0.55)',
} as const;

// Gradient pairs (start, end) for hero sections
export const gradients = {
  teal: ['#0D9488', '#0A7268'] as [string, string],
  darkTeal: ['#0A7268', '#064E3B'] as [string, string],
  saffron: ['#F57C00', '#E65100'] as [string, string],
  hero: ['#0F172A', '#1E3A5F'] as [string, string],
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
} as const;

export const typography = {
  // Font sizes — clean hierarchy
  xs: 11,
  sm: 13,
  base: 15,
  lg: 17,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  // Weights
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
} as const;

// Shadows with richer depth
export const shadows = {
  xs: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0A7268',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;

// Reusable style building blocks
export const card = {
  backgroundColor: colors.surface,
  borderRadius: radius.lg,
  padding: spacing['2xl'],
  borderWidth: 3,
  borderColor: colors.border,
  shadowColor: '#0A0A0A',
  shadowOffset: { width: 4, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: 4,
};

export const input = {
  height: 52,
  borderWidth: 1.5,
  borderColor: colors.border,
  borderRadius: radius.lg,
  paddingHorizontal: spacing.lg,
  fontSize: typography.base,
  color: colors.neutral[900],
  backgroundColor: colors.neutral[50],
};

export const button = {
  primary: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  secondary: {
    height: 54,
    backgroundColor: colors.neutral[100],
    borderRadius: radius.xl,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  danger: {
    height: 54,
    backgroundColor: colors.error,
    borderRadius: radius.xl,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
  saffron: {
    height: 54,
    backgroundColor: colors.saffron,
    borderRadius: radius.xl,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  },
};

// TouchableOpacity activeOpacity for consistent press feedback
export const touchOpacity = 0.78;
