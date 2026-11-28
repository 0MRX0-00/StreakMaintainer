import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
  const { user, token, logout } = useAuth();
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [completingHabitId, setCompletingHabitId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [celebrationCount, setCelebrationCount] = useState(0);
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

  async function handleCreateHabit(name: string) {
    if (!token) return;
    const tempId = `temp-${Date.now()}`;
    const optimisticHabit = {
      id: tempId,
      name,
      currentStreak: 0,
      longestStreak: 0,
      completedToday: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const previous = progress;
    setProgress((prev) =>
      prev ? { ...prev, habits: [...prev.habits, optimisticHabit] } : prev
    );
    try {
      const { habit } = await api.createHabit(token, name);
      setProgress((prev) =>
        prev
          ? {
              ...prev,
              habits: prev.habits.map((h) => (h.id === tempId ? habit : h)),
            }
          : prev
      );
    } catch (err) {
      setProgress(previous);
      throw err;
    }
  }

  async function handleUpdateHabit(id: string, name: string) {
    if (!token) return;
    const previous = progress;
    setProgress((prev) =>
      prev
        ? {
            ...prev,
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
      prev ? { ...prev, habits: prev.habits.filter((h) => h.id !== id) } : prev
    );
    try {
      await api.deleteHabit(token, id);
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    }
  }

  async function handleCompleteHabit(habitId: string) {
    if (!token || completingHabitId || !progress) return;
    if (habitId.startsWith('temp-')) return;

    const previous = progress;
    const prevStage = progress.characterStage;
    const nextTotalXp = progress.totalXp + 10;
    const nextLevel = Math.floor(nextTotalXp / 100) + 1;
    const nextStage = getStageForLevel(nextLevel);
    const nextStreak = progress.completedToday
      ? progress.currentStreak
      : progress.currentStreak + 1;

    // Instant 0ms optimistic update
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
        h.id === habitId
          ? { ...h, completedToday: true, currentStreak: h.currentStreak + 1 }
          : h
      ),
    });
    setCelebrationCount((c) => c + 1);
    setError(null);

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
    } catch (err) {
      setProgress(previous);
      handleApiError(err);
    } finally {
      setCompletingHabitId(null);
    }
  }

  if (isLoading && !progress) {
    return (
      <LinearGradient
        colors={[Colors.bgDeep, Colors.bgMid, Colors.bgLight]}
        style={styles.center}
      >
        <ActivityIndicator size="large" color={Colors.accentOrchid} />
        <Text style={styles.loadingText}>Summoning your hero...</Text>
      </LinearGradient>
    );
  }

  const currentStreak = progress?.currentStreak ?? 0;
  const longestStreak = progress?.longestStreak ?? 0;
  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';

  return (
    <LinearGradient
      colors={[Colors.bgDeep, Colors.bgMid, Colors.bgLight]}
      style={styles.flex}
    >
      <SafeAreaView style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadProgress(true)}
              tintColor={Colors.accentOrchid}
            />
          }
        >
          {/* 1. Profile Bar */}
          <View style={styles.profileBar}>
            <View style={styles.profileLeft}>
              <LinearGradient
                colors={[Colors.accentPurple, Colors.accentMagenta]}
                style={styles.avatarCircle}
              >
                <Text style={styles.avatarInitials}>
                  {getInitials(user?.fullName)}
                </Text>
              </LinearGradient>
              <View>
                <Text style={styles.profileName} numberOfLines={1}>
                  {user?.fullName ?? 'Adventurer'}
                </Text>
                <Text style={styles.profileSub}>{stage} Rank</Text>
              </View>
            </View>

            <Pressable
              onPress={logout}
              style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.8 }]}
            >
              <Ionicons
                name="log-out-outline"
                size={16}
                color={Colors.textSecondary}
              />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={Colors.danger} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          {/* 2. Streak Stats Strip */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <View style={styles.statIconWrap}>
                <Ionicons name="flame" size={22} color={Colors.accentFlame} />
              </View>
              <View>
                <Text style={styles.statLabel}>DAILY STREAK</Text>
                <Text style={styles.statValue}>
                  {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            </View>

            <View style={styles.statCard}>
              <View style={[styles.statIconWrap, styles.trophyIconWrap]}>
                <Ionicons name="trophy" size={20} color={Colors.accentOrchid} />
              </View>
              <View>
                <Text style={styles.statLabel}>BEST STREAK</Text>
                <Text style={styles.statValue}>
                  {longestStreak} {longestStreak === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            </View>
          </View>

          {/* 3. RPG Character & XP Progress */}
          <LinearGradient
            colors={[Colors.cardElevated, Colors.card]}
            style={styles.heroCard}
          >
            <RpgCharacter
              stage={stage}
              level={level}
              celebrationTrigger={celebrationCount}
            />

            <View style={styles.divider} />

            <XpProgressBar
              level={level}
              xpIntoLevel={progress?.xpIntoLevel ?? 0}
              xpForNextLevel={progress?.xpForNextLevel ?? 100}
              totalXp={progress?.totalXp ?? 0}
            />
          </LinearGradient>

          {/* 4. Multi-Habit Daily Tasks */}
          <HabitCard
            habits={progress?.habits ?? []}
            completingHabitId={completingHabitId}
            onCreateHabit={handleCreateHabit}
            onUpdateHabit={handleUpdateHabit}
            onDeleteHabit={handleDeleteHabit}
            onCompleteHabit={handleCompleteHabit}
          />
        </ScrollView>

        <LevelUpBanner
          visible={levelUpState.visible}
          newLevel={levelUpState.newLevel}
          stage={stage}
          evolved={levelUpState.evolved}
          onDismiss={() => setLevelUpState((s) => ({ ...s, visible: false }))}
        />
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: {
    flex: 1,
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
    backgroundColor: Colors.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
  },
  profileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  profileName: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    maxWidth: 180,
  },
  profileSub: {
    color: Colors.accentOrchid,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.cardElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
  },
  logoutText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.45)',
    borderRadius: Radii.md,
    padding: 12,
  },
  errorBannerText: {
    color: '#FDA4AF',
    fontSize: 13,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.accentFlameSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophyIconWrap: {
    backgroundColor: Colors.accentVioletSoft,
    borderColor: Colors.accentViolet,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  statValue: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 1,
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
});
