// Dashboard — Habicat-inspired RPG habit tracker layout
// Profile bar → streak card → hero panel (char + XP bars) → quest list
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HabitCard } from '../../components/HabitCard';
import { LevelUpBanner } from '../../components/LevelUpBanner';
import { RankInfoModal } from '../../components/RankInfoModal';
import { getLeagueRank } from '../../components/RankSystem';
import { RpgCharacter } from '../../components/RpgCharacter';
import { Colors, Radii, Spacing } from '../../components/Theme';
import { XpProgressBar } from '../../components/XpProgressBar';
import {
  ApiRequestError,
  CharacterStage,
  ProgressDTO,
  api,
} from '../../services/apiClient';
import { useAuth } from '../../services/authContext';
import {
  ensureNotificationPermission,
  syncDailyReminder,
} from '../../services/notificationService';

function getStageForLevel(level: number): CharacterStage {
  if (level >= 10) return 'Warrior';
  if (level >= 5) return 'Apprentice';
  return 'Beginner';
}

export default function DashboardScreen() {
  const { user, token, selectedAvatar, logout } = useAuth();
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [completingHabitId, setCompletingHabitId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebrationCount, setCelebrationCount] = useState(0);
  const [isRankModalOpen, setIsRankModalOpen] = useState(false);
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
        const res = await api.getProgress(token);
        setProgress(res.progress);
      } catch (err) {
        handleApiError(err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token, handleApiError]
  );

  useEffect(() => {
    void loadProgress(false);
    void ensureNotificationPermission();
  }, [loadProgress]);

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
      setLevelUpState({ visible: true, newLevel: nextLevel, evolved: nextStage !== prevStage });
    }

    try {
      const result = await api.completeHabit(token, habitId);
      setProgress(result.progress);
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    } finally {
      setCompletingHabitId(null);
    }
  }

  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';
  const league = getLeagueRank(level);
  const currentStreak = progress?.currentStreak ?? 0;
  const longestStreak = progress?.longestStreak ?? 0;
  const totalXp = progress?.totalXp ?? 0;

  // Date header
  const now = new Date();
  const dayName = now.toLocaleDateString('en-US', { weekday: 'long' });
  const dateFmt = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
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
        {/* ── 1. TOP NAV BAR ─────────────────────────── */}
        <View style={styles.topBar}>
          {/* Avatar + name + rank */}
          <Pressable
            onPress={() => router.push('/(app)/settings')}
            style={styles.profileRow}
          >
            <View style={styles.avatarRing}>
              <Image
                source={
                  selectedAvatar === 'female'
                    ? require('../../assets/avatars/female_3d.jpg')
                    : require('../../assets/avatars/male_3d.jpg')
                }
                style={styles.avatarImg}
                resizeMode="cover"
              />
            </View>
            <View style={styles.profileText}>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.fullName ?? 'Adventurer'}
              </Text>
              <Pressable
                onPress={() => setIsRankModalOpen(true)}
                style={styles.rankRow}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              >
                <Text style={[styles.rankLabel, { color: league.accentColor }]}>
                  {league.crestEmoji} {league.name}
                </Text>
                <View style={styles.infoBtn}>
                  <Text style={styles.infoBtnText}>!</Text>
                </View>
              </Pressable>
            </View>
          </Pressable>

          {/* Date + settings */}
          <View style={styles.topRight}>
            <Text style={styles.dateLabel}>{dayName}</Text>
            <Text style={styles.dateVal}>{dateFmt}</Text>
          </View>
        </View>

        {/* Error banner */}
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={Colors.error} />
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        {/* ── 2. HERO PANEL ──────────────────────────── */}
        <LinearGradient
          colors={['#1C1035', Colors.cardBackground, '#1A1230']}
          style={styles.heroPanel}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <RpgCharacter
            stage={stage}
            level={level}
            celebrationTrigger={celebrationCount}
            currentStreak={currentStreak}
            totalXp={totalXp}
          />

          {/* Divider */}
          <View style={styles.divider} />

          {/* XP + streak progress bars */}
          <XpProgressBar
            level={level}
            xpIntoLevel={progress?.xpIntoLevel ?? 0}
            xpForNextLevel={progress?.xpForNextLevel ?? 100}
            totalXp={totalXp}
            currentStreak={currentStreak}
            longestStreak={longestStreak}
          />
        </LinearGradient>

        {/* ── 3. STREAK QUICK-STATS ROW ──────────────── */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statBoxIcon}>🔥</Text>
            <Text style={styles.statBoxVal}>{currentStreak}</Text>
            <Text style={styles.statBoxLabel}>STREAK</Text>
          </View>
          <View style={[styles.statBox, styles.statBoxMid]}>
            <Text style={styles.statBoxIcon}>🏆</Text>
            <Text style={styles.statBoxVal}>{longestStreak}</Text>
            <Text style={styles.statBoxLabel}>BEST</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxIcon}>⚔️</Text>
            <Text style={styles.statBoxVal}>Lv.{level}</Text>
            <Text style={styles.statBoxLabel}>LEVEL</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statBoxIcon}>✨</Text>
            <Text style={styles.statBoxVal}>{totalXp}</Text>
            <Text style={styles.statBoxLabel}>XP</Text>
          </View>
        </View>

        {/* ── 4. QUEST LOG ───────────────────────────── */}
        <View style={styles.questSection}>
          <HabitCard
            habits={progress?.habits ?? []}
            onCreateHabit={handleCreateHabit}
            onUpdateHabit={handleUpdateHabit}
            onDeleteHabit={handleDeleteHabit}
            onCompleteHabit={handleMarkDone}
            completingHabitId={completingHabitId}
          />
        </View>
      </ScrollView>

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
  screen: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    paddingBottom: 24,
    gap: Spacing.sm,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 4,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarRing: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: Colors.primary,
    overflow: 'hidden',
    backgroundColor: Colors.deepViolet,
  },
  avatarImg: { width: '100%', height: '100%' },
  profileText: { flex: 1 },
  profileName: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  rankLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  infoBtn: {
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: Colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBtnText: {
    color: Colors.background,
    fontSize: 10,
    fontWeight: '900',
  },
  topRight: {
    alignItems: 'flex-end',
  },
  dateLabel: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dateVal: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },

  // Error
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
  },
  errorBannerText: { color: Colors.error, fontSize: 12, flex: 1 },

  // Hero panel
  heroPanel: {
    marginHorizontal: Spacing.md,
    borderRadius: Radii.xl,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.md,
    paddingTop: Spacing.lg,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.md,
  },

  // Stats row
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: Spacing.md,
    gap: 6,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.sm,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 2,
  },
  statBoxMid: {
    borderColor: Colors.goldSoft,
  },
  statBoxIcon: { fontSize: 16 },
  statBoxVal: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  statBoxLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },

  // Quest section
  questSection: {
    marginHorizontal: Spacing.md,
  },
});
