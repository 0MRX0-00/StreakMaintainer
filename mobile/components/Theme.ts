export const Colors = {
  // Exact Violet UI Theme Palette
  primary: '#8B5CF6',
  deepViolet: '#6D28D9',
  background: '#100B1F',
  secondaryBackground: '#1A1230',
  cardBackground: '#24183D',
  lightViolet: '#C4B5FD',
  textPrimary: '#F5F3FF',
  textSecondary: '#A69DBB',
  success: '#34D399',
  error: '#F87171',

  // Subtle derived surface & border tokens
  border: '#342654',
  borderActive: '#8B5CF6',
  mutedSurface: '#2D2347',
  primarySoft: 'rgba(139, 92, 246, 0.16)',
  successSoft: 'rgba(52, 211, 153, 0.14)',
  errorSoft: 'rgba(248, 113, 113, 0.14)',
  flame: '#F59E0B',
  flameSoft: 'rgba(245, 158, 11, 0.14)',
  gold: '#FBBF24',
} as const;

export const Spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 26,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  full: 999,
} as const;
