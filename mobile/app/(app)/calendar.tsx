import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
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
import { Colors, Radii, Spacing } from '../../components/Theme';
import { CompletionHistoryDTO, api } from '../../services/apiClient';
import { useAuth } from '../../services/authContext';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function getInitialMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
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
  const { token } = useAuth();
  const [month, setMonth] = useState(getInitialMonthKey);
  const [history, setHistory] = useState<CompletionHistoryDTO | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (targetMonth: string) => {
      if (!token) return;
      setIsLoading(true);
      setError(null);
      try {
        const res = await api.getHistory(token, targetMonth);
        setHistory(res.history);
        setSelectedDate((prev) => prev ?? res.history.todayKey);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load history');
      } finally {
        setIsLoading(false);
      }
    },
    [token]
  );

  useFocusEffect(
    useCallback(() => {
      void loadHistory(month);
    }, [loadHistory, month])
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

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${month}-${String(d).padStart(2, '0')}`;
      cells.push({ dateKey, day: d });
    }
    return cells;
  }, [month]);

  function getDayStatus(dateKey: string): 'completed' | 'missed' | 'pending' | 'future' {
    if (completedSet.has(dateKey)) return 'completed';
    const todayKey = history?.todayKey ?? '';
    if (!todayKey || dateKey > todayKey) return 'future';
    if (dateKey === todayKey) return 'pending';
    if (history?.habitCreatedDate && dateKey < history.habitCreatedDate) {
      return 'future';
    }
    return 'missed';
  }

  function describeSelectedDate(dateKey: string): string {
    const status = getDayStatus(dateKey);
    if (status === 'completed') return 'Completed (+10 XP earned)';
    if (status === 'missed') return 'Missed day';
    if (status === 'pending') return 'Today — pending completion';
    if (history?.habitCreatedDate && dateKey < history.habitCreatedDate) {
      return 'Before habit was created';
    }
    return 'Upcoming date';
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.pageTitle}>Completion History</Text>

        {/* Streak Summary */}
        <View style={styles.streakRow}>
          <View style={styles.streakBox}>
            <Ionicons name="flame" size={20} color={Colors.flame} />
            <View>
              <Text style={styles.streakLabel}>CURRENT STREAK</Text>
              <Text style={styles.streakVal}>
                {history?.currentStreak ?? 0}{' '}
                {(history?.currentStreak ?? 0) === 1 ? 'Day' : 'Days'}
              </Text>
            </View>
          </View>

          <View style={styles.streakBox}>
            <Ionicons name="trophy-outline" size={20} color={Colors.lightViolet} />
            <View>
              <Text style={styles.streakLabel}>LONGEST STREAK</Text>
              <Text style={styles.streakVal}>
                {history?.longestStreak ?? 0}{' '}
                {(history?.longestStreak ?? 0) === 1 ? 'Day' : 'Days'}
              </Text>
            </View>
          </View>
        </View>

        {/* Calendar Card */}
        <View style={styles.calendarCard}>
          <View style={styles.monthHeader}>
            <Pressable
              onPress={() => setMonth((m) => shiftMonth(m, -1))}
              style={styles.navBtn}
              accessibilityLabel="Previous month"
            >
              <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
            </Pressable>

            <Text style={styles.monthTitle}>{formatMonthLabel(month)}</Text>

            <Pressable
              onPress={() => setMonth((m) => shiftMonth(m, 1))}
              style={styles.navBtn}
              accessibilityLabel="Next month"
            >
              <Ionicons name="chevron-forward" size={20} color={Colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.weekHeader}>
            {WEEKDAYS.map((day) => (
              <Text key={day} style={styles.weekDayText}>
                {day}
              </Text>
            ))}
          </View>

          {isLoading && !history ? (
            <View style={styles.loaderWrap}>
              <ActivityIndicator color={Colors.primary} />
            </View>
          ) : (
            <View style={styles.grid}>
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const status = getDayStatus(cell.dateKey);
                const isToday = cell.dateKey === history?.todayKey;
                const isSelected = cell.dateKey === selectedDate;

                return (
                  <Pressable
                    key={cell.dateKey}
                    onPress={() => setSelectedDate(cell.dateKey)}
                    style={[
                      styles.dayCell,
                      status === 'completed' && styles.dayCompleted,
                      status === 'missed' && styles.dayMissed,
                      isToday && styles.dayTodayOutline,
                      isSelected && styles.daySelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        status === 'missed' && styles.dayTextMissed,
                        status === 'completed' && styles.dayTextCompleted,
                      ]}
                    >
                      {cell.day}
                    </Text>
                    {status === 'completed' ? (
                      <View style={styles.completedDot} />
                    ) : status === 'missed' ? (
                      <View style={styles.missedDot} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Legend */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.legendText}>Completed</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: Colors.textSecondary }]}
              />
              <Text style={styles.legendText}>Missed</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.legendTodayBox} />
              <Text style={styles.legendText}>Today</Text>
            </View>
          </View>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {/* Selected Date Status */}
        {selectedDate ? (
          <View style={styles.selectedCard}>
            <Text style={styles.selectedDateLabel}>{selectedDate}</Text>
            <Text style={styles.selectedStatusText}>
              {describeSelectedDate(selectedDate)}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  pageTitle: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  streakRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  streakBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
  },
  streakLabel: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  streakVal: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  calendarCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  navBtn: {
    padding: 8,
    borderRadius: Radii.sm,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  monthTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  weekHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  loaderWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radii.sm,
    padding: 2,
  },
  dayCompleted: {
    backgroundColor: Colors.primarySoft,
  },
  dayMissed: {
    backgroundColor: Colors.mutedSurface,
  },
  dayTodayOutline: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  daySelected: {
    borderWidth: 1.5,
    borderColor: Colors.lightViolet,
  },
  dayText: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  dayTextCompleted: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  dayTextMissed: {
    color: Colors.textSecondary,
  },
  completedDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 2,
  },
  missedDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textSecondary,
    opacity: 0.6,
    marginTop: 2,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendTodayBox: {
    width: 10,
    height: 10,
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  legendText: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  selectedCard: {
    backgroundColor: Colors.cardBackground,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  selectedDateLabel: {
    color: Colors.lightViolet,
    fontSize: 13,
    fontWeight: '700',
  },
  selectedStatusText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  errorText: {
    color: Colors.error,
    fontSize: 13,
  },
});
