export interface LeagueRank {
  id: string;
  name: string;
  tierNumber: number;
  minLevel: number;
  maxLevel: number; // 999 for top rank
  title: string;
  accentColor: string;
  badgeBg: string;
  badgeBorder: string;
  icon: string; // Ionicons glyph name
  crestEmoji: string;
  perk: string;
  description: string;
}

export const LEAGUE_RANKS: LeagueRank[] = [
  {
    id: 'bronze',
    name: 'Bronze League',
    tierNumber: 1,
    minLevel: 1,
    maxLevel: 2,
    title: 'Novice Recruit',
    accentColor: '#CD7F32',
    badgeBg: 'rgba(205, 127, 50, 0.16)',
    badgeBorder: '#CD7F32',
    icon: 'shield-outline',
    crestEmoji: '🥉',
    perk: 'Base Daily Habit Unlocked',
    description: 'The journey begins. Build your initial consistency and ignite your daily streak flame.',
  },
  {
    id: 'silver',
    name: 'Silver League',
    tierNumber: 2,
    minLevel: 3,
    maxLevel: 4,
    title: 'Adept Adventurer',
    accentColor: '#C0C0C0',
    badgeBg: 'rgba(192, 192, 192, 0.16)',
    badgeBorder: '#E2E8F0',
    icon: 'shield-half',
    crestEmoji: '🥈',
    perk: '+10 XP Completion Bonus',
    description: 'Your habits are taking root. Discipline is transforming into daily instinct.',
  },
  {
    id: 'gold',
    name: 'Gold League',
    tierNumber: 3,
    minLevel: 5,
    maxLevel: 7,
    title: 'Elite Knight',
    accentColor: '#F59E0B',
    badgeBg: 'rgba(245, 158, 11, 0.16)',
    badgeBorder: '#FBBF24',
    icon: 'shield',
    crestEmoji: '🥇',
    perk: 'Arcane Aura Unlocked',
    description: 'A proven warrior of routine. Glowing golden aura surrounds your profile.',
  },
  {
    id: 'crystal',
    name: 'Crystal League',
    tierNumber: 4,
    minLevel: 8,
    maxLevel: 11,
    title: 'Crystal Vanguard',
    accentColor: '#A855F7',
    badgeBg: 'rgba(168, 85, 247, 0.18)',
    badgeBorder: '#C084FC',
    icon: 'diamond-outline',
    crestEmoji: '💎',
    perk: 'Crystal Streak Shield',
    description: 'Crystalline focus. Only the top 20% of habit builders reach this realm.',
  },
  {
    id: 'master',
    name: 'Master League',
    tierNumber: 5,
    minLevel: 12,
    maxLevel: 15,
    title: 'Shadow Master',
    accentColor: '#EF4444',
    badgeBg: 'rgba(239, 68, 68, 0.18)',
    badgeBorder: '#F87171',
    icon: 'flame',
    crestEmoji: '🔥',
    perk: 'Ruby Master Badge',
    description: 'True mastery over procrastination. Habits are now an unbreakable lifestyle.',
  },
  {
    id: 'champion',
    name: 'Champion League',
    tierNumber: 6,
    minLevel: 16,
    maxLevel: 19,
    title: 'Mythic Champion',
    accentColor: '#8B5CF6',
    badgeBg: 'rgba(139, 92, 246, 0.22)',
    badgeBorder: '#A78BFA',
    icon: 'trophy',
    crestEmoji: '🏆',
    perk: 'Royal Champion Crest',
    description: 'A legendary force of daily discipline. You stand among the champion elite.',
  },
  {
    id: 'titan',
    name: 'Titan League',
    tierNumber: 7,
    minLevel: 20,
    maxLevel: 24,
    title: 'Titan Conqueror',
    accentColor: '#06B6D4',
    badgeBg: 'rgba(6, 182, 212, 0.20)',
    badgeBorder: '#22D3EE',
    icon: 'flash',
    crestEmoji: '⚡',
    perk: 'Titan Cosmic Frame',
    description: 'Incredible dedication. Daily mastery of mind, body, and habit execution.',
  },
  {
    id: 'legend',
    name: 'Legend League',
    tierNumber: 8,
    minLevel: 25,
    maxLevel: 999,
    title: 'Eternal Legend',
    accentColor: '#EC4899',
    badgeBg: 'rgba(236, 72, 153, 0.22)',
    badgeBorder: '#F472B6',
    icon: 'star',
    crestEmoji: '👑',
    perk: 'Legendary Golden Crown',
    description: 'The pinnacle of human consistency. Your streak is eternal and unstoppable.',
  },
];

export function getLeagueRank(level: number): LeagueRank {
  const safeLevel = Math.max(1, level);
  for (const rank of LEAGUE_RANKS) {
    if (safeLevel >= rank.minLevel && safeLevel <= rank.maxLevel) {
      return rank;
    }
  }
  return LEAGUE_RANKS[LEAGUE_RANKS.length - 1];
}

export function getNextLeagueRank(level: number): LeagueRank | null {
  const current = getLeagueRank(level);
  const nextIdx = LEAGUE_RANKS.findIndex((r) => r.id === current.id) + 1;
  return nextIdx < LEAGUE_RANKS.length ? LEAGUE_RANKS[nextIdx] : null;
}
