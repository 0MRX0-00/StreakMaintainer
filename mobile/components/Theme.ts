// StreakUp — Habicat-Inspired Pixel-Art RPG Theme System
export const Colors = {
  // Core dark backgrounds (exact matte charcoal-violet from Habicat reference)
  background: '#181524',
  secondaryBackground: '#1E1B2C',
  cardBackground: '#242035',
  surfaceRaised: '#2C283E',
  bannerIndigoTop: '#24294D',
  bannerIndigoBottom: '#1C1A2B',

  // Violet & Accent Spectrum
  primary: '#8B5CF6',
  deepViolet: '#6D28D9',
  lightViolet: '#A78BFA',
  accentViolet: '#9353FF',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#9692A8',
  textMuted: '#68637E',

  // Semantic & RPG HUD colors
  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.14)',
  error: '#F87171',
  errorSoft: 'rgba(248, 113, 113, 0.14)',
  warning: '#F5C542',

  // RPG accents
  flame: '#F59E0B',
  flameSoft: 'rgba(245, 158, 11, 0.14)',
  gold: '#F5C542',
  goldSoft: 'rgba(245, 197, 66, 0.16)',
  heartRed: '#EF4444',
  gemCyan: '#38BDF8',
  pawPink: '#EC4899',

  // Borders & surfaces
  border: '#35304B',
  divider: '#2A263C',
  borderActive: '#8B5CF6',
  borderSuccess: 'rgba(34, 197, 94, 0.4)',
  mutedSurface: '#262238',
  primarySoft: 'rgba(139, 92, 246, 0.16)',
  primaryMid: 'rgba(139, 92, 246, 0.28)',
  trackBg: '#191726',
  trackBorder: '#35304B',

  // Legacy aliases
  statBg: '#242035',
  questBg: '#1E1B2C',
} as const;

export const Fonts = {
  pixel: 'PixelRegular',
  pixelHud: 'PixelDisplay',
  pixelBold: 'PixelBold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 18,
  xl: 24,
} as const;

export const Radii = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 12,
  xl: 16,
  full: 999,
} as const;

export const Borders = {
  thin: 1,
  regular: 1.5,
  thick: 2,
} as const;
