// StreakUp — Pixel-Art RPG Theme System
// Violet dark-fantasy palette + game-layout tokens
export const Colors = {
  // Core backgrounds
  background: '#100B1F',
  secondaryBackground: '#1A1230',
  cardBackground: '#24183D',
  surfaceRaised: '#2C1E4A',    // slightly lighter card surface

  // Violet spectrum
  primary: '#8B5CF6',
  deepViolet: '#6D28D9',
  lightViolet: '#C4B5FD',
  accentViolet: '#7C3AED',

  // Text
  textPrimary: '#F5F3FF',
  textSecondary: '#A69DBB',
  textMuted: '#6B5F82',

  // Semantic
  success: '#34D399',
  successSoft: 'rgba(52, 211, 153, 0.12)',
  error: '#F87171',
  errorSoft: 'rgba(248, 113, 113, 0.12)',
  warning: '#FBBF24',

  // Accent aliases
  flame: '#F59E0B',
  flameSoft: 'rgba(245, 158, 11, 0.12)',
  gold: '#FBBF24',
  goldSoft: 'rgba(251, 191, 36, 0.14)',

  // Borders & surfaces
  border: '#342654',
  borderActive: '#8B5CF6',
  borderSuccess: 'rgba(52,211,153,0.4)',
  mutedSurface: '#2D2347',
  primarySoft: 'rgba(139, 92, 246, 0.14)',
  primaryMid: 'rgba(139, 92, 246, 0.25)',

  // Pixel-art tinted backgrounds for stat badges
  statBg: '#1E1538',
  questBg: '#1C1430',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const Radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  full: 999,
} as const;

// Pixel-art inspired border widths
export const Borders = {
  thin: 1,
  regular: 1.5,
  thick: 2,
} as const;
