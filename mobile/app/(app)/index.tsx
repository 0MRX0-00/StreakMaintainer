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
import { ApiRequestError, ProgressDTO, api } from '../../services/apiClient';
import { useAuth } from '../../services/authContext';

function getInitials(name?: string): string {
  if (!name) return 'H';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function DashboardScreen() {
  const { user, token, logout } = useAuth();
  const [progress, setProgress] = useState<ProgressDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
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
    await api.createHabit(token, name);
    await loadProgress(false);
  }

  async function handleUpdateHabit(name: string) {
    if (!token) return;
    await api.updateHabit(token, name);
    await loadProgress(false);
  }

  async function handleDeleteHabit() {
    if (!token) return;
    try {
      await api.deleteHabit(token);
      await loadProgress(false);
    } catch (err) {
      handleApiError(err);
    }
  }

  async function handleMarkDone() {
    if (!token || !progress?.habitName || progress.completedToday || isCompleting) {
      return;
    }
    setIsCompleting(true);
    setError(null);
    try {
      const prevStage = progress.characterStage;
      const result = await api.completeHabit(token);
      setProgress(result.progress);
      setCelebrationCount((c) => c + 1);

      if (result.leveledUp) {
        setLevelUpState({
          visible: true,
          newLevel: result.progress.currentLevel,
          evolved: result.progress.characterStage !== prevStage,
        });
      }
    } catch (err) {
      handleApiError(err);
      await loadProgress(false);
    } finally {
      setIsCompleting(false);
    }
  }

  if (isLoading && !progress) {
    return (
      <LinearGradient colors={[Colors.bgDeep, Colors.bgMid]} style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accentPurple} />
        <Text style={styles.loadingText}>Summoning your hero...</Text>
      </LinearGradient>
    );
  }

  const currentStreak = progress?.currentStreak ?? 0;
  const longestStreak = progress?.longestStreak ?? 0;
  const level = progress?.currentLevel ?? 1;
  const stage = progress?.characterStage ?? 'Beginner';
  const hasHabit = Boolean(progress?.habitName);
  const completedToday = Boolean(progress?.completedToday);

  return (
    <LinearGradient colors={[Colors.bgDeep, Colors.bgMid]} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadProgress(true)}
              tintColor={Colors.accentPurple}
            />
          }
        >
          {/* 1. Profile Bar */}
          <View style={styles.profileBar}>
            <View style={styles.profileLeft}>
              <LinearGradient
                colors={[Colors.accentPurple, Colors.accentBlue]}
                style={styles.avatarCircle}
              >
                <Text style={styles.avatarInitials}>{getInitials(user?.fullName)}</Text>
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
              <Ionicons name="log-out-outline" size={17} color={Colors.textSecondary} />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </View>

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={18} color={Colors.danger} />
              <Text style={styles.errorBannerText}>{error}</Text>
            </View>
          ) : null}

          {/* 2. Streak Card */}
          <View style={styles.streakCard}>
            <View style={styles.streakMain}>
              <View style={styles.flameCircle}>
                <Ionicons name="flame" size={28} color={Colors.accentFlame} />
              </View>
              <View>
                <Text style={styles.streakLabel}>CURRENT STREAK</Text>
                <Text style={styles.streakValue}>
                  {currentStreak} {currentStreak === 1 ? 'Day' : 'Days'}
                </Text>
              </View>
            </View>

            <View style={styles.bestBox}>
              <Ionicons name="trophy-outline" size={15} color={Colors.accentGold} />
              <Text style={styles.bestText}>Best: {longestStreak}</Text>
            </View>
          </View>

          {/* 3. RPG Character & XP Progress */}
          <View style={styles.heroCard}>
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
          </View>

          {/* 4. Today's Habit */}
          <HabitCard
            habitName={progress?.habitName ?? null}
            completedToday={completedToday}
            onCreateHabit={handleCreateHabit}
            onUpdateHabit={handleUpdateHabit}
            onDeleteHabit={handleDeleteHabit}
          />

          {/* 5. Prominent "Mark as Done" Action */}
          {hasHabit ? (
            <Pressable
              onPress={handleMarkDone}
              disabled={completedToday || isCompleting}
              style={({ pressed }) => [
                styles.completeBtnWrap,
                pressed && !completedToday && { transform: [{ scale: 0.985 }] },
              ]}
            >
              <LinearGradient
                colors={
                  completedToday
                    ? ['#166534', '#14532D']
                    : [Colors.accentFlame, '#EA580C']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.completeBtn}
              >
                {isCompleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <View style={styles.completeBtnContent}>
                    <Ionicons
                      name={completedToday ? 'checkmark-done-circle' : 'flash'}
                      size={22}
                      color="#FFFFFF"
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
              </LinearGradient>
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
    paddingVertical: 12,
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
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.cardElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
  },
  logoutText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: Radii.md,
    padding: 12,
  },
  errorBannerText: {
    color: '#FCA5A5',
    fontSize: 13,
    flex: 1,
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.card,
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
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: Colors.accentFlameSoft,
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 47, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakLabel: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  streakValue: {
    color: Colors.textPrimary,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  bestBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.full,
  },
  bestText: {
    color: Colors.accentGold,
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: Colors.card,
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
  completeBtnWrap: {
    borderRadius: Radii.lg,
    overflow: 'hidden',
    marginTop: 4,
  },
  completeBtn: {
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  completeBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  xpChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  xpChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
