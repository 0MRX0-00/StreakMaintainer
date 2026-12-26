// Profile & Stats screen — Hi Hero + Settings -> Hero Card -> STR/INT/AGI -> Rank Key Banner -> Tracking + 1-Month Activity Tracker -> Achievements
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabicatHeroCard } from '../../components/HabicatHeroCard';
import { MonthlyActivityTracker } from '../../components/MonthlyActivityTracker';
import {
  PixelFeatherIcon,
  PixelKeyIcon,
  PixelStaffIcon,
  PixelSwordIcon,
} from '../../components/PixelIcons';
import { RankInfoModal } from '../../components/RankInfoModal';
import { getLeagueRank } from '../../components/RankSystem';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import { CompletionHistoryDTO, ProgressDTO, api } from '../../services/apiClient';
import { useAuth } from '../../services/authContext';
import {
  PlayerInventoryState,
  loadInventoryState,
} from '../../services/inventoryService';

export default function ProfileScreen() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [history, setHistory] = useState<CompletionHistoryDTO | null>(null);
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [inv, setInv] = useState<PlayerInventoryState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [histRes, progRes, invRes] = await Promise.all([
        api.getHistory(token),
        api.getProgress(token),
        loadInventoryState(),
      ]);
      setHistory(histRes.history);
      setProgress(progRes.progress);
      setInv(invRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';
  const totalXp = progress?.totalXp ?? 0;
  const currentStreak = history?.currentStreak ?? progress?.currentStreak ?? 0;
  const longestStreak = history?.longestStreak ?? progress?.longestStreak ?? 0;
  const habits = progress?.habits ?? [];
  const doneToday = habits.filter((h) => h.completedToday).length;
  const totalCheckIns = Math.max(history?.completedDates.length ?? 0, Math.floor(totalXp / 10));
  const league = getLeagueRank(level);

  const strStat = Math.max(1, Math.round(level * 4 + currentStreak * 2));
  const intStat = Math.max(1, Math.round(level * 3 + Math.floor(totalXp / 25)));
  const agiStat = Math.max(1, Math.round(level * 2 + longestStreak * 2));

  const achievements = [
    {
      id: 'first',
      title: 'First Step',
      desc: 'Complete your first daily habit',
      unlocked: totalXp >= 10,
      icon: '⚔️',
    },
    {
      id: 'streak3',
      title: '3-Day Flame',
      desc: 'Reach a 3-day habit streak',
      unlocked: longestStreak >= 3,
      icon: '🔥',
    },
    {
      id: 'lv5',
      title: 'Arcane Apprentice',
      desc: 'Evolve your hero at Level 5',
      unlocked: level >= 5,
      icon: '🔮',
    },
    {
      id: 'lv10',
      title: 'Mythic Warrior',
      desc: 'Reach Hero Level 10',
      unlocked: level >= 10,
      icon: '👑',
    },
  ];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Top Header: "Hi, Name" + "Settings" */}
      <View style={styles.topHeader}>
        <View style={{ width: 54 }} />
        <Text style={styles.hiTitle} numberOfLines={1}>
          Hi, {user?.fullName ?? 'Adventurer'}
        </Text>
        <Pressable onPress={() => router.push('/settings')} hitSlop={8}>
          <Text style={styles.settingsLink}>Settings</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero Card */}
        <HabicatHeroCard
          stage={stage}
          xpIntoLevel={progress?.xpIntoLevel ?? 0}
          xpForNextLevel={progress?.xpForNextLevel ?? 100}
          doneCount={doneToday}
          totalCount={habits.length}
          equipped={inv?.equipped}
        />

        {/* STR / INT / AGI 3-card row */}
        <View style={styles.attrRow}>
          <View style={styles.attrCard}>
            <PixelSwordIcon size={22} />
            <View>
              <Text style={styles.attrLabel}>STR</Text>
              <Text style={styles.attrVal}>{strStat}</Text>
            </View>
          </View>
          <View style={styles.attrCard}>
            <PixelStaffIcon size={22} />
            <View>
              <Text style={styles.attrLabel}>INT</Text>
              <Text style={styles.attrVal}>{intStat}</Text>
            </View>
          </View>
          <View style={styles.attrCard}>
            <PixelFeatherIcon size={22} />
            <View>
              <Text style={styles.attrLabel}>AGI</Text>
              <Text style={styles.attrVal}>{agiStat}</Text>
            </View>
          </View>
        </View>

        {/* Rank Banner */}
        <Pressable
          onPress={() => setIsRankModalOpen(true)}
          style={({ pressed }) => [styles.rankBanner, pressed && { opacity: 0.85 }]}
        >
          <View style={styles.rankBannerLeft}>
            <PixelKeyIcon size={20} />
            <Text style={styles.rankBannerText} numberOfLines={1}>
              {league.name} · {league.title}
            </Text>
          </View>
          <Text style={styles.rankBannerLink}>View !</Text>
        </Pressable>

        {/* Tracking Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tracking</Text>
          <Text style={styles.sectionAction}>{history?.month ?? ''}</Text>
        </View>

        <View style={styles.statsSummaryCard}>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Total Check-ins</Text>
            <Text style={styles.summaryVal}>{totalCheckIns} times</Text>
          </View>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Best Streak</Text>
            <Text style={styles.summaryVal}>{longestStreak} days</Text>
          </View>
          <View style={styles.summaryCol}>
            <Text style={styles.summaryLabel}>Streak</Text>
            <Text style={styles.summaryVal}>{currentStreak} days</Text>
          </View>
        </View>

        {/* 1-Month LeetCode-style Activity Tracker */}
        <MonthlyActivityTracker history={history} isLoading={isLoading} />

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={15} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Achievements Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Achievements</Text>
          <Text style={styles.sectionAction}>Show More</Text>
        </View>

        <View style={styles.achievementsCard}>
          {achievements.some((a) => a.unlocked) ? (
            achievements.map((ach, idx) => (
              <View
                key={ach.id}
                style={[
                  styles.achRow,
                  idx < achievements.length - 1 && styles.achRowBorder,
                  !ach.unlocked && { opacity: 0.45 },
                ]}
              >
                <Text style={styles.achIcon}>{ach.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.achTitle}>{ach.title}</Text>
                  <Text style={styles.achDesc}>{ach.desc}</Text>
                </View>
                <View style={[styles.achBadge, ach.unlocked && styles.achBadgeDone]}>
                  <Text style={styles.achBadgeText}>
                    {ach.unlocked ? 'EARNED' : 'LOCKED'}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyNoticeBox}>
              <Text style={styles.emptyNoticeTitle}>
                Dear, you haven&apos;t earned any achievements yet.
              </Text>
              <Text style={styles.emptyNoticeSub}>
                You can earn achievements as you use the app, and there might be hidden ones to discover!
              </Text>
            </View>
          )}
        </View>

        {/* Badge Showcase Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Badge Showcase</Text>
        </View>
        <View style={styles.noticeCard}>
          <Text style={styles.noticeCardTitle}>The Showcase is Empty</Text>
          <Text style={styles.noticeCardSub}>
            You Can Participate in Monthly Challenges to Earn Limited Badges for That Month Upon Completion
          </Text>
        </View>

        {/* Completed Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Completed</Text>
        </View>
        <View style={styles.noticeCard}>
          <Text style={styles.noticeCardTitle}>Keep it up!</Text>
          <Text style={styles.noticeCardSub}>
            If you&apos;ve completed a habit, you can click &apos;Complete,&apos; and the habit will be archived and displayed here.
          </Text>
        </View>
      </ScrollView>

      <RankInfoModal
        visible={isRankModalOpen}
        currentLevel={level}
        onClose={() => setIsRankModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    paddingBottom: 10,
  },
  hiTitle: {
    flex: 1,
    textAlign: 'center',
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 17,
  },
  settingsLink: {
    color: Colors.primary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },

  scroll: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 28,
    gap: 12,
  },

  // STR / INT / AGI
  attrRow: {
    flexDirection: 'row',
    gap: 8,
  },
  attrCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  attrLabel: {
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  attrVal: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
  },

  // Rank Banner
  rankBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rankBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rankBannerText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
    flex: 1,
  },
  rankBannerLink: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 13,
    marginLeft: 8,
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
  },
  sectionAction: {
    color: Colors.primary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },

  // Tracking summary
  statsSummaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  summaryCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
  },
  summaryVal: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 16,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radii.sm,
    padding: 10,
  },
  errorText: { color: Colors.error, fontSize: 12, flex: 1 },

  // Achievements
  achievementsCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    overflow: 'hidden',
  },
  achRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  achRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  achIcon: { fontSize: 22 },
  achTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  achDesc: {
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 1,
  },
  achBadge: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  achBadgeDone: {
    backgroundColor: Colors.primarySoft,
    borderColor: Colors.primary,
  },
  achBadgeText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },

  // Empty Notice Cards
  emptyNoticeBox: {
    padding: 14,
    gap: 6,
  },
  emptyNoticeTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 13,
    lineHeight: 18,
  },
  emptyNoticeSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  noticeCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 6,
  },
  noticeCardTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  noticeCardSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
});
