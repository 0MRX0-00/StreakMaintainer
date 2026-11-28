// Progress & Journal screen — Inspired by Habicat Screenshots 6 & 7:
// Hi Hero + Settings -> Hero Card -> STR/INT/AGI -> Rank Key Banner -> Tracking + Paw Matrix -> Calendar + Achievements
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabicatHeroCard } from '../../components/HabicatHeroCard';
import {
  PixelFeatherIcon,
  PixelKeyIcon,
  PixelPawIcon,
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

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getInitialMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export default function CalendarScreen() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [month, setMonth] = useState(getInitialMonthKey);
  const [history, setHistory] = useState<CompletionHistoryDTO | null>(null);
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [inv, setInv] = useState<PlayerInventoryState | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);

  const loadData = useCallback(
    async (targetMonth: string) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const [histRes, progRes, invRes] = await Promise.all([
          api.getHistory(token, targetMonth),
          api.getProgress(token),
          loadInventoryState(),
        ]);
        setHistory(histRes.history);
        setProgress(progRes.progress);
        setInv(invRes);
        setSelectedDate((prev) => prev ?? histRes.history.todayKey);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load journal');
      } finally {
        setIsLoading(false);
      }
    },
    [token]
  );

  useFocusEffect(
    useCallback(() => {
      void loadData(month);
    }, [loadData, month])
  );

  const completedSet = useMemo(
    () => new Set(history?.completedDates ?? []),
    [history?.completedDates]
  );

  const calendarCells = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const firstWeekday = new Date(y, m - 1, 1).getDay();
    const daysInMonth = new Date(y, m, 0).getDate();
    const cells: ({ dateKey: string; day: number } | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ dateKey: `${month}-${String(d).padStart(2, '0')}`, day: d });
    }
    return cells;
  }, [month]);

  // 3-month paw matrix data matching Screenshots 6 & 7
  const pawMonths = useMemo(() => {
    const [curY, curM] = getInitialMonthKey().split('-').map(Number);
    const months: { label: string; days: { key: string; filled: boolean; isToday: boolean }[] }[] = [];
    for (let offset = -2; offset <= 0; offset++) {
      const d = new Date(curY, curM - 1 + offset, 1);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const mKey = `${y}-${String(m).padStart(2, '0')}`;
      const count = new Date(y, m, 0).getDate();
      const days: { key: string; filled: boolean; isToday: boolean }[] = [];
      for (let day = 1; day <= count; day++) {
        const key = `${mKey}-${String(day).padStart(2, '0')}`;
        days.push({
          key,
          filled: completedSet.has(key),
          isToday: key === history?.todayKey,
        });
      }
      months.push({ label: SHORT_MONTHS[m - 1], days });
    }
    return months;
  }, [completedSet, history?.todayKey]);

  function getDayStatus(dateKey: string): 'completed' | 'missed' | 'pending' | 'future' {
    if (completedSet.has(dateKey)) return 'completed';
    const todayKey = history?.todayKey ?? '';
    if (!todayKey || dateKey > todayKey) return 'future';
    if (dateKey === todayKey) return 'pending';
    if (history?.habitCreatedDate && dateKey < history.habitCreatedDate) return 'future';
    return 'missed';
  }

  function describeSelectedDate(dateKey: string): string {
    const status = getDayStatus(dateKey);
    if (status === 'completed') return 'Quest completed! +10 XP earned';
    if (status === 'missed') return 'Quest missed — restart your flame today';
    if (status === 'pending') return 'Today — check in on your habits';
    if (history?.habitCreatedDate && dateKey < history.habitCreatedDate) return 'Before your first quest';
    return 'Upcoming date';
  }

  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';
  const totalXp = progress?.totalXp ?? 0;
  const currentStreak = history?.currentStreak ?? progress?.currentStreak ?? 0;
  const longestStreak = history?.longestStreak ?? progress?.longestStreak ?? 0;
  const habits = progress?.habits ?? [];
  const doneToday = habits.filter((h) => h.completedToday).length;
  const totalCheckIns = Math.max(completedSet.size, Math.floor(totalXp / 10));
  const league = getLeagueRank(level);

  // Derived RPG stats (matching Screenshot 7)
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
      {/* Top Header (Screenshot 6 & 7: "Hi, Name" + "Settings") */}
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
        {/* Hero Card (Screenshot 7) */}
        <HabicatHeroCard
          stage={stage}
          xpIntoLevel={progress?.xpIntoLevel ?? 0}
          xpForNextLevel={progress?.xpForNextLevel ?? 100}
          doneCount={doneToday}
          totalCount={habits.length}
          equipped={inv?.equipped}
        />

        {/* STR / INT / AGI 3-card row (Screenshot 7) */}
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

        {/* Purple-Bordered Rank Banner (exact Screenshot 7 "Upgrade to Unlock" style) */}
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

        {/* Tracking Section (Screenshot 6 & 7) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tracking</Text>
          <Text style={styles.sectionAction}>{formatMonthLabel(month)}</Text>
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

        {/* 3-Month Pixel Paw Matrix Card (Screenshot 6 & 7) */}
        <View style={styles.pawMatrixCard}>
          {pawMonths.map((pm) => (
            <View key={pm.label} style={styles.pawMonthRow}>
              <Text style={styles.pawMonthLabel}>{pm.label}</Text>
              <View style={styles.pawGrid}>
                {pm.days.map((d) => (
                  <View
                    key={d.key}
                    style={[styles.pawCell, d.isToday && styles.pawCellToday]}
                  >
                    <PixelPawIcon
                      size={11}
                      filled={d.filled}
                      fillColor={Colors.pawPink}
                      emptyColor="#423D57"
                    />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* Full Interactive Monthly Calendar */}
        <View style={styles.calendarCard}>
          <View style={styles.monthNav}>
            <Pressable
              onPress={() => setMonth((m) => shiftMonth(m, -1))}
              style={styles.navBtn}
            >
              <Ionicons name="chevron-back" size={16} color={Colors.textPrimary} />
            </Pressable>
            <Text style={styles.monthTitle}>{formatMonthLabel(month)}</Text>
            <Pressable
              onPress={() => setMonth((m) => shiftMonth(m, 1))}
              style={styles.navBtn}
            >
              <Ionicons name="chevron-forward" size={16} color={Colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((d, i) => (
              <Text key={i} style={styles.weekDay}>{d}</Text>
            ))}
          </View>

          {isLoading && !history ? (
            <View style={{ paddingVertical: 24, alignItems: 'center' }}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <View style={styles.grid}>
              {calendarCells.map((cell, idx) => {
                if (!cell) return <View key={`e-${idx}`} style={styles.dayCell} />;
                const status = getDayStatus(cell.dateKey);
                const isToday = cell.dateKey === history?.todayKey;
                const isSelected = cell.dateKey === selectedDate;
                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => setSelectedDate(cell.dateKey)}
                    style={[
                      styles.dayCell,
                      status === 'completed' && styles.dayCellCompleted,
                      status === 'missed' && styles.dayCellMissed,
                      isToday && styles.dayCellToday,
                      isSelected && styles.dayCellSelected,
                    ]}
                  >
                    {status === 'completed' ? (
                      <Ionicons name="checkmark" size={14} color="#FFF" />
                    ) : (
                      <Text
                        style={[
                          styles.dayNum,
                          status === 'missed' && { color: Colors.textMuted },
                          isToday && { color: Colors.lightViolet },
                        ]}
                      >
                        {cell.day}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}

          {selectedDate ? (
            <View style={styles.selectedInfo}>
              <Text style={styles.selectedDateText}>{selectedDate}</Text>
              <Text style={styles.selectedStatusText}>{describeSelectedDate(selectedDate)}</Text>
            </View>
          ) : null}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={15} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Achievements Section (Screenshot 6) */}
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
                Dear, you haven't earned any achievements yet.
              </Text>
              <Text style={styles.emptyNoticeSub}>
                You can earn achievements as you use the app, and there might be hidden ones to discover!
              </Text>
            </View>
          )}
        </View>

        {/* Badge Showcase Section (Screenshot 6) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Badge Showcase</Text>
        </View>
        <View style={styles.noticeCard}>
          <Text style={styles.noticeCardTitle}>The Showcase is Empty</Text>
          <Text style={styles.noticeCardSub}>
            You Can Participate in Monthly Challenges to Earn Limited Badges for That Month Upon Completion
          </Text>
        </View>

        {/* Completed Section (Screenshot 6) */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Completed</Text>
        </View>
        <View style={styles.noticeCard}>
          <Text style={styles.noticeCardTitle}>Keep it up!</Text>
          <Text style={styles.noticeCardSub}>
            If you've completed a habit, you can click 'Complete,' and the habit will be archived and displayed here.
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

  // 3-Month Paw Matrix
  pawMatrixCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    padding: 12,
    gap: 10,
  },
  pawMonthRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pawMonthLabel: {
    width: 30,
    color: Colors.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  pawGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  pawCell: {
    width: 15,
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 3,
  },
  pawCellToday: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
  },

  // Monthly calendar
  calendarCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.md,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  dayCellCompleted: { backgroundColor: Colors.primary },
  dayCellMissed: { backgroundColor: Colors.mutedSurface },
  dayCellToday: { borderWidth: 1.5, borderColor: Colors.primary },
  dayCellSelected: { borderWidth: 1.5, borderColor: Colors.lightViolet },
  dayNum: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  selectedInfo: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedDateText: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  selectedStatusText: {
    color: Colors.textSecondary,
    fontSize: 12,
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

  // Habicat Empty Notice Cards (Screenshot 6)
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
