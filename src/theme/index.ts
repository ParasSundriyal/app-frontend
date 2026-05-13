/**
 * Char Dham Yatra — Design System 2026
 * Premium mountain-spiritual aesthetic: teal + saffron + clean neutrals.
 */

export const colors = {
  // Primary (teal — spiritual, calm)
  primary: '#0D9488',
  primaryDark: '#0A7268',
  primaryHover: '#0F766E',
  primaryMuted: '#CCFBF1',
  primarySubtle: '#F0FDFA',

  // Saffron / Marigold accent (warmth, spiritual energy)
  saffron: '#F57C00',
  saffronLight: '#FF9800',
  saffronMuted: '#FFF3E0',
  saffronSubtle: '#FFF8F0',

  // Secondary / accent
  secondary: '#475569',
  secondaryMuted: '#E2E8F0',

  // Neutrals (slate)
  neutral: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },

  // Semantic
  success: '#059669',
  successMuted: '#D1FAE5',
  warning: '#D97706',
  warningMuted: '#FEF3C7',
  error: '#DC2626',
  errorMuted: '#FEE2E2',
  info: '#2563EB',
  infoMuted: '#DBEAFE',

  // Surface
  background: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  borderFocus: '#0D9488',

  // Overlay
  overlay: 'rgba(15, 23, 42, 0.5)',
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
  borderRadius: radius['2xl'],
  padding: spacing['2xl'],
  ...shadows.md,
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
