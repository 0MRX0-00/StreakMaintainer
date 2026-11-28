// Dashboard — Exact Habicat-inspired dark RPG layout:
// Top HUD bar -> Horizontal Hero Card -> 7-Day Week Strip -> Habits/Quest List + Floating '+' FAB
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabicatHeroCard } from '../../components/HabicatHeroCard';
import { HabitCard } from '../../components/HabitCard';
import { LevelUpBanner } from '../../components/LevelUpBanner';
import { PixelHudBar } from '../../components/PixelHudBar';
import { RankInfoModal } from '../../components/RankInfoModal';
import { Colors, Fonts, Radii, Spacing } from '../../components/Theme';
import {
  ApiRequestError,
  CharacterStage,
  ProgressDTO,
  api,
} from '../../services/apiClient';
import { useAuth } from '../../services/authContext';
import {
  PlayerInventoryState,
  attackBoss,
  loadInventoryState,
} from '../../services/inventoryService';
import {
  ensureNotificationPermission,
  syncDailyReminder,
} from '../../services/notificationService';

function getStageForLevel(level: number): CharacterStage {
  if (level >= 10) return 'Warrior';
  if (level >= 5) return 'Apprentice';
  return 'Beginner';
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function DashboardScreen() {
  const { user, token, logout } = useAuth();
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [inv, setInv] = useState<PlayerInventoryState | null>(null);
  const [bossHitNotice, setBossHitNotice] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [completingHabitId, setCompletingHabitId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebrationCount, setCelebrationCount] = useState(0);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [levelUpState, setLevelUpState] = useState<{
    visible: boolean;
    newLevel: number;
    evolved: boolean;
  }>({ visible: false, newLevel: 1, evolved: false });

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiRequestError && err.status === 401) {
        void logout();
        return;
      }
      setError(err instanceof Error ? err.message : 'Something went wrong');
    },
    [logout]
  );

  const loadProgress = useCallback(
    async (refresh = false) => {
      if (!token) return;
      if (refresh) setIsRefreshing(true);
      try {
        setError(null);
        const [res, invRes] = await Promise.all([
          api.getProgress(token),
          loadInventoryState(),
        ]);
        setProgress(res.progress);
        setInv(invRes);
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsRefreshing(false);
      }
    },
    [token, handleApiError]
  );

  useFocusEffect(
    useCallback(() => {
      void loadProgress(false);
    }, [loadProgress])
  );

  useEffect(() => {
    void ensureNotificationPermission();
  }, []);

  useEffect(() => {
    if (!progress || !token) return;
    const habits = progress.habits ?? [];
    void syncDailyReminder({
      enabled: user?.reminderEnabled ?? false,
      hour: user?.reminderHour ?? 20,
      minute: user?.reminderMinute ?? 0,
      habits,
    });
  }, [progress, token, user]);

  async function handleCreateHabit(name: string) {
    if (!token) return;
    const res = await api.createHabit(token, name);
    setProgress((prev) =>
      prev ? { ...prev, habits: [...prev.habits, res.habit] } : prev
    );
  }

  async function handleUpdateHabit(id: string, name: string) {
    if (!token) return;
    const res = await api.updateHabit(token, id, name);
    setProgress((prev) =>
      prev
        ? {
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === id ? { ...h, name: res.habit.name } : h
            ),
          }
        : prev
    );
  }

  async function handleDeleteHabit(id: string) {
    if (!token || !progress) return;
    const previous = progress;
    setProgress((prev) =>
      prev ? { ...prev, habits: prev.habits.filter((h) => h.id !== id) } : prev
    );
    try {
      await api.deleteHabit(token, id);
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    }
  }

  async function handleMarkDone(habitId: string) {
    if (!token || !progress || completingHabitId) return;
    const targetHabit = progress.habits.find((h) => h.id === habitId);
    if (!targetHabit || targetHabit.completedToday) return;

    const previous = progress;
    const prevStage = progress.characterStage;
    const nextTotalXp = progress.totalXp + 10;
    const nextLevel = Math.floor(nextTotalXp / 100) + 1;
    const nextStage = getStageForLevel(nextLevel);
    const nextStreak = progress.currentStreak + 1;

    setCompletingHabitId(habitId);
    setError(null);
    setProgress({
      ...progress,
      totalXp: nextTotalXp,
      currentLevel: nextLevel,
      xpIntoLevel: nextTotalXp % 100,
      characterStage: nextStage,
      currentStreak: nextStreak,
      longestStreak: Math.max(progress.longestStreak, nextStreak),
      habits: progress.habits.map((h) =>
        h.id === habitId
          ? { ...h, completedToday: true, currentStreak: h.currentStreak + 1 }
          : h
      ),
    });
    setCelebrationCount((c) => c + 1);

    if (nextLevel > progress.currentLevel) {
      setLevelUpState({
        visible: true,
        newLevel: nextLevel,
        evolved: nextStage !== prevStage,
      });
    }

    try {
      const result = await api.completeHabit(token, habitId);
      setProgress(result.progress);
      // Attack active Habitica Boss Quest
      const bossRes = await attackBoss(35);
      setInv(bossRes.newState);
      if (bossRes.bossDefeated) {
        setBossHitNotice('🎉 BOSS SLAIN! Earned +500 GP Gold & +100 Free Gems!');
      } else {
        setBossHitNotice("💥 -35 DMG to The Dread Drag'on! +25 GP Gold!");
      }
      setTimeout(() => setBossHitNotice(null), 3500);
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    } finally {
      setCompletingHabitId(null);
    }
  }

  // Last 7 days ending on Today (Screenshot 4 strip)
  const weekStrip = useMemo(() => {
    const today = new Date();
    const list: { label: string; dayNum: number; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      list.push({
        label: SHORT_DAYS[d.getDay()],
        dayNum: d.getDate(),
        isToday: i === 0,
      });
    }
    return list;
  }, []);

  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';
  const currentStreak = progress?.currentStreak ?? 0;
  const totalXp = progress?.totalXp ?? 0;
  const habits = progress?.habits ?? [];
  const doneCount = habits.filter((h) => h.completedToday).length;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {/* Top 3-Item RPG HUD Bar */}
      <PixelHudBar
        level={level}
        currentStreak={currentStreak}
        totalXp={totalXp}
        onPressRank={() => setIsRankModalOpen(true)}
        onPressSettings={() => router.push('/settings')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadProgress(true)}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={Colors.error} />
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        {/* Horizontal Hero Card */}
        <View style={styles.sectionPad}>
          <HabicatHeroCard
            stage={stage}
            xpIntoLevel={progress?.xpIntoLevel ?? 0}
            xpForNextLevel={progress?.xpForNextLevel ?? 100}
            doneCount={doneCount}
            totalCount={habits.length}
            celebrationTrigger={celebrationCount}
            equipped={inv?.equipped}
          />
        </View>

        {/* 7-Day Week Strip (exact Screenshot 4 layout) */}
        <View style={styles.weekStrip}>
          {weekStrip.map((item, idx) => (
            <View key={idx} style={styles.weekCol}>
              <Text
                style={[
                  styles.weekDayLabel,
                  item.isToday && styles.weekDayLabelToday,
                ]}
              >
                {item.label}
              </Text>
              {item.isToday ? (
                <View style={styles.todayPill}>
                  <Text style={styles.todayPillText}>Today</Text>
                </View>
              ) : (
                <View style={styles.dayNumWrap}>
                  <Text style={styles.dayNumText}>{item.dayNum}</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {bossHitNotice ? (
          <View style={styles.bossNoticeBox}>
            <Text style={styles.bossNoticeText}>{bossHitNotice}</Text>
          </View>
        ) : null}

        {/* Habitica Boss Quest Battle Card */}
        {inv?.activeBoss ? (
          <View style={styles.bossBattleCard}>
            <View style={styles.bossHeaderRow}>
              <View style={styles.bossEmojiCircle}>
                <Text style={styles.bossEmoji}>{inv.activeBoss.emoji}</Text>
              </View>
              <View style={styles.bossDetails}>
                <View style={styles.bossNameRow}>
                  <Text style={styles.bossName}>{inv.activeBoss.name}</Text>
                  <Text style={styles.bossHpNum}>
                    {inv.activeBoss.currentHp}/{inv.activeBoss.maxHp} HP
                  </Text>
                </View>
                <Text style={styles.bossSub}>{inv.activeBoss.title}</Text>
              </View>
            </View>

            {/* Red Boss Health Bar */}
            <View style={styles.bossHpTrack}>
              <View
                style={[
                  styles.bossHpFill,
                  {
                    width: `${Math.max(
                      0,
                      Math.min(
                        100,
                        (inv.activeBoss.currentHp / inv.activeBoss.maxHp) * 100
                      )
                    )}%`,
                  },
                ]}
              />
            </View>

            <View style={styles.bossBottomRow}>
              <Text style={styles.bossCombatTip}>
                ⚔️ Completing habits deals -35 DMG to the boss!
              </Text>
              <Text style={styles.bossRewardTip}>
                Drops: +{inv.activeBoss.rewardGold} GP & +{inv.activeBoss.rewardGems} Gems
              </Text>
            </View>
          </View>
        ) : null}

        {/* Habit Quest List / Empty Cat State */}
        <View style={styles.questWrap}>
          <HabitCard
            habits={habits}
            onCreateHabit={handleCreateHabit}
            onUpdateHabit={handleUpdateHabit}
            onDeleteHabit={handleDeleteHabit}
            onCompleteHabit={handleMarkDone}
            completingHabitId={completingHabitId}
            isAddModalOpen={isAddModalOpen}
            onCloseAddModal={() => setIsAddModalOpen(false)}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
        </View>
      </ScrollView>

      {/* Bottom-Right Pixel '+' Floating Action Button */}
      <Pressable
        onPress={() => setIsAddModalOpen(true)}
        style={({ pressed }) => [
          styles.fab,
          pressed && { transform: [{ translateY: 2 }], opacity: 0.9 },
        ]}
        accessibilityLabel="Add new habit"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>

      <LevelUpBanner
        visible={levelUpState.visible}
        newLevel={levelUpState.newLevel}
        stage={stage}
        evolved={levelUpState.evolved}
        onDismiss={() => setLevelUpState((s) => ({ ...s, visible: false }))}
      />
      <RankInfoModal
        visible={isRankModalOpen}
        currentLevel={level}
        onClose={() => setIsRankModalOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: 92,
  },
  sectionPad: {
    paddingHorizontal: Spacing.md,
  },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radii.sm,
    padding: 10,
    marginHorizontal: Spacing.md,
    marginBottom: 10,
  },
  errorBannerText: {
    color: Colors.error,
    fontSize: 12,
    flex: 1,
  },

  // 7-day strip
  weekStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    marginTop: 18,
    marginBottom: 16,
  },
  weekCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  weekDayLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  weekDayLabelToday: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  dayNumWrap: {
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumText: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 14,
  },
  todayPill: {
    backgroundColor: Colors.primary,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayPillText: {
    color: '#FFFFFF',
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },

  // Quest wrap
  questWrap: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },

  // Habitica Boss Quest styles
  bossNoticeBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: '#EF4444',
    borderRadius: Radii.sm,
    padding: 8,
    marginHorizontal: Spacing.md,
    marginBottom: 10,
    alignItems: 'center',
  },
  bossNoticeText: {
    color: '#FCA5A5',
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  bossBattleCard: {
    backgroundColor: '#1E1B2B',
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: '#EF4444',
    padding: 12,
    marginHorizontal: Spacing.md,
    marginBottom: 14,
    gap: 8,
  },
  bossHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bossEmojiCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  bossEmoji: {
    fontSize: 24,
  },
  bossDetails: {
    flex: 1,
  },
  bossNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bossName: {
    color: '#F87171',
    fontFamily: Fonts.pixel,
    fontSize: 13,
  },
  bossHpNum: {
    color: '#FCA5A5',
    fontFamily: Fonts.pixelHud,
    fontSize: 11,
  },
  bossSub: {
    color: Colors.textSecondary,
    fontSize: 10,
    marginTop: 1,
  },
  bossHpTrack: {
    height: 8,
    backgroundColor: '#12101A',
    borderRadius: 4,
    overflow: 'hidden',
  },
  bossHpFill: {
    height: '100%',
    backgroundColor: '#EF4444',
    borderRadius: 4,
  },
  bossBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bossCombatTip: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  bossRewardTip: {
    color: '#FBBF24',
    fontFamily: Fonts.pixel,
    fontSize: 9,
  },

  // Pixel FAB '+'
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    borderBottomWidth: 4,
    borderBottomColor: Colors.deepViolet,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
});
