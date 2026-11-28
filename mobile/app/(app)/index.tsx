import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { syncDailyReminder } from '../../services/notificationService';

function getInitials(name?: string): string {
  if (!name) return 'H';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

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
  const [isCompleting, setIsCompleting] = useState(false);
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
  }, [loadProgress]);

  // Keep scheduled local notifications synced with habit name & today's completion state
  useEffect(() => {
    if (!user || !progress) return;
    const activeHabit = progress.habits[0] ?? null;
    void syncDailyReminder({
      enabled: user.reminderEnabled,
      hour: user.reminderHour,
      minute: user.reminderMinute,
      habitName: activeHabit?.name ?? null,
      completedToday: Boolean(activeHabit?.completedToday),
    });
  }, [user, progress]);

  async function handleCreateHabit(name: string) {
    if (!token) return;
    const { habit } = await api.createHabit(token, name);
    setProgress((prev) =>
      prev ? { ...prev, habits: [habit], habitName: habit.name } : prev
    );
  }

  async function handleUpdateHabit(id: string, name: string) {
    if (!token) return;
    const previous = progress;
    setProgress((prev) =>
      prev
        ? {
            ...prev,
            habitName: name,
            habits: prev.habits.map((h) => (h.id === id ? { ...h, name } : h)),
          }
        : prev
    );
    try {
      const { habit } = await api.updateHabit(token, id, name);
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              habitName: habit.name,
              habits: prev.habits.map((h) => (h.id === id ? habit : h)),
            }
          : prev
      );
    } catch (err) {
      setProgress(previous);
      throw err;
    }
  }

  async function handleDeleteHabit(id: string) {
    if (!token) return;
    const previous = progress;
    setProgress((prev) =>
      prev
        ? { ...prev, habits: [], habitName: null, currentStreak: 0 }
        : prev
    );
    try {
      await api.deleteHabit(token, id);
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    }
  }

  async function handleMarkDone() {
    const activeHabit = progress?.habits[0];
    if (!token || !activeHabit || activeHabit.completedToday || isCompleting || !progress) {
      return;
    }

    const previous = progress;
    const prevStage = progress.characterStage;
    const nextTotalXp = progress.totalXp + 10;
    const nextLevel = Math.floor(nextTotalXp / 100) + 1;
    const nextStage = getStageForLevel(nextLevel);
    const nextStreak = progress.currentStreak + 1;

    setIsCompleting(true);
    setError(null);

    // Optimistic update
    setProgress({
      ...progress,
      totalXp: nextTotalXp,
      currentLevel: nextLevel,
      xpIntoLevel: nextTotalXp % 100,
      characterStage: nextStage,
      currentStreak: nextStreak,
      longestStreak: Math.max(progress.longestStreak, nextStreak),
      completedToday: true,
      habits: progress.habits.map((h) =>
        h.id === activeHabit.id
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
      const result = await api.completeHabit(token, activeHabit.id);
      setProgress(result.progress);
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    } finally {
      setIsCompleting(false);
    }
  }

  if (isLoading && !progress) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading your hero...</Text>
      </SafeAreaView>
    );
  }

  const activeHabit = progress?.habits[0] ?? null;
  const currentStreak = progress?.currentStreak ?? 0;
  const longestStreak = progress?.longestStreak ?? 0;
  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';
  const completedToday = Boolean(activeHabit?.completedToday);
  const league = getLeagueRank(level);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadProgress(true)}
            tintColor={Colors.primary}
          />
        }
      >
        {/* 1. Small Profile Section */}
        <View style={styles.profileBar}>
          <View style={styles.profileLeft}>
            <View style={styles.avatarCircle}>
              <Image
                source={
                  selectedAvatar === 'female'
                    ? require('../../assets/avatars/female_3d.jpg')
                    : require('../../assets/avatars/male_3d.jpg')
                }
                style={styles.avatarCircleImg}
                resizeMode="cover"
              />
            </View>
            <View>
              <Text style={styles.profileName} numberOfLines={1}>
                {user?.fullName ?? 'Adventurer'}
              </Text>
              <Pressable
                onPress={() => setIsRankModalOpen(true)}
                style={styles.rankPill}
                hitSlop={6}
              >
                <Text style={[styles.profileSub, { color: league.accentColor }]}>
                  {league.crestEmoji} {league.name}
                </Text>
                <View style={[styles.infoCircle, { backgroundColor: league.accentColor }]}>
                  <Text style={styles.infoCircleText}>!</Text>
                </View>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={() => router.push('/(app)/settings')}
            style={({ pressed }) => [styles.settingsBtn, pressed && { opacity: 0.8 }]}
            accessibilityLabel="Open settings"
          >
            <Ionicons name="settings-outline" size={18} color={Colors.lightViolet} />
          </Pressable>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={Colors.error} />
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        ) : null}

        {/* 2. Current Streak with Flame Icon */}
        <View style={styles.streakCard}>
          <View style={styles.streakMain}>
            <View style={styles.flameCircle}>
              <Ionicons name="flame" size={26} color={Colors.flame} />
            </View>
            <View>
              <Text style={styles.streakLabel}>CURRENT STREAK</Text>
              <Text style={styles.streakValue}>
                {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
              </Text>
            </View>
          </View>

          <View style={styles.bestBox}>
            <Ionicons name="trophy-outline" size={14} color={Colors.lightViolet} />
            <Text style={styles.bestText}>Best: {longestStreak}</Text>
          </View>
        </View>

        {/* 3. RPG Character inside subtle violet gradient panel + XP Bar */}
        <LinearGradient
          colors={[Colors.cardBackground, Colors.secondaryBackground]}
          style={styles.heroCard}
        >
          <RpgCharacter
            stage={stage}
            level={level}
            celebrationTrigger={celebrationCount}
            onPressRank={() => setIsRankModalOpen(true)}
          />

          <View style={styles.divider} />

          <XpProgressBar
            level={level}
            xpIntoLevel={progress?.xpIntoLevel ?? 0}
            xpForNextLevel={progress?.xpForNextLevel ?? 100}
            totalXp={progress?.totalXp ?? 0}
          />
        </LinearGradient>

        {/* 4. Today's Habit */}
        <HabitCard
          habit={activeHabit}
          onCreateHabit={handleCreateHabit}
          onUpdateHabit={handleUpdateHabit}
          onDeleteHabit={handleDeleteHabit}
        />

        {/* 5. Mark as Done Button */}
        {activeHabit ? (
          <Pressable
            onPress={handleMarkDone}
            disabled={completedToday || isCompleting}
            style={({ pressed }) => [
              styles.completeBtn,
              completedToday ? styles.completeBtnDone : styles.completeBtnActive,
              pressed && !completedToday && { opacity: 0.9 },
            ]}
          >
            {isCompleting ? (
              <ActivityIndicator color={Colors.textPrimary} />
            ) : (
              <View style={styles.completeBtnContent}>
                <Ionicons
                  name={completedToday ? 'checkmark-circle' : 'flash'}
                  size={20}
                  color={Colors.textPrimary}
                />
                <Text style={styles.completeBtnText}>
                  {completedToday ? 'Completed Today' : 'Mark as Done'}
                </Text>
                {!completedToday ? (
                  <View style={styles.xpChip}>
                    <Text style={styles.xpChipText}>+10 XP</Text>
                  </View>
                ) : null}
              </View>
            )}
          </Pressable>
        ) : null}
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
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  profileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  profileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.deepViolet,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarCircleImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  profileName: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    maxWidth: 200,
  },
  profileSub: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '700',
  },
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  infoCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCircleText: {
    color: '#100B1F',
    fontSize: 9,
    fontWeight: '900',
  },
  settingsBtn: {
    padding: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.errorSoft,
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: Radii.md,
    padding: 12,
  },
  errorBannerText: {
    color: Colors.error,
    fontSize: 13,
    flex: 1,
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  streakMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  flameCircle: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: Colors.flameSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  streakValue: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  bestBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  bestText: {
    color: Colors.lightViolet,
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: Spacing.sm,
  },
  completeBtn: {
    borderRadius: Radii.lg,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeBtnActive: {
    backgroundColor: Colors.primary,
  },
  completeBtnDone: {
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  completeBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  completeBtnText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  xpChip: {
    backgroundColor: Colors.deepViolet,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  xpChipText: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
});
