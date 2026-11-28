// StreakUp — Habicat-Inspired Pixel-Art RPG Theme System
export const Colors = {
  // Core dark backgrounds (exact matte charcoal-violet from reference)
  background: '#181622',
  secondaryBackground: '#1E1B2B',
  cardBackground: '#242132',
  surfaceRaised: '#2D2940',
  bannerIndigoTop: '#24294D',
  bannerIndigoBottom: '#1C1A2B',

  // Violet spectrum
  primary: '#8B5CF6',
  deepViolet: '#6D28D9',
  lightViolet: '#A78BFA',
  accentViolet: '#9353FF',

  // Text
  textPrimary: '#F4F3F8',
  textSecondary: '#8F8B9F',
  textMuted: '#635E74',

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
  gemCyan: '#22D3EE',
  pawPink: '#EC4899',

  // Borders & surfaces
  border: '#332F44',
  divider: '#2E2A3E',
  borderActive: '#8B5CF6',
  borderSuccess: 'rgba(34, 197, 94, 0.4)',
  mutedSurface: '#2A2639',
  primarySoft: 'rgba(139, 92, 246, 0.16)',
  primaryMid: 'rgba(139, 92, 246, 0.28)',
  trackBg: '#171421',
  trackBorder: '#3F3A52',

  // Legacy aliases kept for compatibility
  statBg: '#242132',
  questBg: '#1E1B2B',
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
  lg: 20,
  xl: 28,
} as const;

export const Radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 14,
  xl: 18,
  full: 999,
} as const;

export const Borders = {
  thin: 1,
  regular: 1.5,
  thick: 2,
} as const;
