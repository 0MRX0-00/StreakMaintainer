export const Colors = {
  // Deep obsidian-violet backgrounds
  bgDeep: '#090414',
  bgMid: '#130829',
  bgLight: '#1B0C3A',

  // Purple-tinted card surfaces
  card: '#170C30',
  cardElevated: '#231347',
  border: '#351F63',
  borderActive: '#7C3AED',

  // Typography
  textPrimary: '#F5F3FF',
  textSecondary: '#C4B5FD',
  textMuted: '#8B7AB8',

  // Violet & Purple primary accents
  accentViolet: '#8B5CF6',
  accentPurple: '#7C3AED',
  accentOrchid: '#C084FC',
  accentMagenta: '#A855F7',
  accentLavender: '#DDD6FE',
  accentGold: '#FBBF24',
  accentFlame: '#F59E0B',
  accentFlameSoft: 'rgba(245, 158, 11, 0.16)',
  accentVioletSoft: 'rgba(139, 92, 246, 0.18)',

  // Status
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.16)',
  danger: '#F43F5E',
  dangerSoft: 'rgba(244, 63, 94, 0.16)',
} as const;

export const Spacing = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 20,
  full: 999,
} as const;
