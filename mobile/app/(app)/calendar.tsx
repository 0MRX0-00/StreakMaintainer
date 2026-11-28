// History / Calendar screen — RPG progress journal aesthetic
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

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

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
    useCallback(() => { void loadHistory(month); }, [loadHistory, month])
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
    if (status === 'completed') return '✅ Quest completed! +10 XP earned';
    if (status === 'missed') return '❌ Quest missed — keep going!';
    if (status === 'pending') return '⚔️ Today — your quest awaits';
    if (history?.habitCreatedDate && dateKey < history.habitCreatedDate) return '📜 Before quest was created';
    return '🔮 Upcoming date';
  }

  // Completion percentage
  const completionPct = useMemo(() => {
    const days = calendarCells.filter((c) => c !== null);
    const completed = days.filter((c) => c && getDayStatus(c.dateKey) === 'completed').length;
    const eligible = days.filter((c) => {
      if (!c) return false;
      const s = getDayStatus(c.dateKey);
      return s === 'completed' || s === 'missed';
    }).length;
    return eligible > 0 ? Math.round((completed / eligible) * 100) : 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calendarCells, completedSet, history]);

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Page title */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>📜 Quest Journal</Text>
          <Text style={styles.pageSub}>Your habit completion history</Text>
        </View>

        {/* ── STREAK STAT CARDS ── */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>🔥</Text>
            <Text style={styles.statValue}>{history?.currentStreak ?? 0}</Text>
            <Text style={styles.statLabel}>CURRENT{'\n'}STREAK</Text>
          </View>
          <View style={[styles.statCard, styles.statCardMid]}>
            <Text style={styles.statIcon}>🏆</Text>
            <Text style={styles.statValue}>{history?.longestStreak ?? 0}</Text>
            <Text style={styles.statLabel}>LONGEST{'\n'}STREAK</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statIcon}>⚡</Text>
            <Text style={styles.statValue}>{completionPct}%</Text>
            <Text style={styles.statLabel}>THIS{'\n'}MONTH</Text>
          </View>
        </View>

        {/* ── CALENDAR CARD ── */}
        <View style={styles.calendarCard}>
          {/* Month nav */}
          <View style={styles.monthNav}>
            <Pressable
              onPress={() => setMonth((m) => shiftMonth(m, -1))}
              style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.65 }]}
            >
              <Ionicons name="chevron-back" size={18} color={Colors.textPrimary} />
            </Pressable>
            <Text style={styles.monthTitle}>{formatMonthLabel(month)}</Text>
            <Pressable
              onPress={() => setMonth((m) => shiftMonth(m, 1))}
              style={({ pressed }) => [styles.navBtn, pressed && { opacity: 0.65 }]}
            >
              <Ionicons name="chevron-forward" size={18} color={Colors.textPrimary} />
            </Pressable>
          </View>

          {/* Weekday headers */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((d, i) => (
              <Text key={i} style={styles.weekDay}>{d}</Text>
            ))}
          </View>

          {/* Day grid */}
          {isLoading && !history ? (
            <View style={styles.loaderWrap}>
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
                      <Text style={styles.dayCheckmark}>✓</Text>
                    ) : (
                      <Text style={[
                        styles.dayNum,
                        status === 'missed' && styles.dayNumMissed,
                        isToday && styles.dayNumToday,
                      ]}>
                        {cell.day}
                      </Text>
                    )}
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
              <View style={[styles.legendDot, { backgroundColor: Colors.mutedSurface }]} />
              <Text style={styles.legendText}>Missed</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { borderWidth: 1.5, borderColor: Colors.primary }]} />
              <Text style={styles.legendText}>Today</Text>
            </View>
          </View>
        </View>

        {/* Error */}
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle" size={15} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Selected date info */}
        {selectedDate ? (
          <View style={styles.selectedCard}>
            <Text style={styles.selectedDateText}>{selectedDate}</Text>
            <Text style={styles.selectedStatusText}>{describeSelectedDate(selectedDate)}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  scroll: {
    padding: Spacing.md,
    gap: Spacing.md,
    paddingBottom: 28,
  },

  pageHeader: { gap: 2 },
  pageTitle: { color: Colors.textPrimary, fontSize: 22, fontWeight: '900' },
  pageSub: { color: Colors.textSecondary, fontSize: 12 },

  // Stats
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: {
    flex: 1,
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: 12,
    alignItems: 'center',
    gap: 3,
  },
  statCardMid: { borderColor: Colors.goldSoft },
  statIcon: { fontSize: 20 },
  statValue: { color: Colors.textPrimary, fontSize: 20, fontWeight: '900' },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    textAlign: 'center',
  },

  // Calendar
  calendarCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.xl,
    padding: Spacing.md,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: Colors.secondaryBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { color: Colors.textPrimary, fontSize: 15, fontWeight: '800' },

  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  loaderWrap: { paddingVertical: 32, alignItems: 'center' },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: {
    width: '14.285%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
    borderRadius: 7,
  },
  dayCellCompleted: { backgroundColor: Colors.primary },
  dayCellMissed: { backgroundColor: Colors.mutedSurface },
  dayCellToday: { borderWidth: 1.5, borderColor: Colors.primary },
  dayCellSelected: { borderWidth: 1.5, borderColor: Colors.lightViolet },

  dayCheckmark: { color: '#fff', fontSize: 13, fontWeight: '900' },
  dayNum: { color: Colors.textPrimary, fontSize: 13, fontWeight: '600' },
  dayNumMissed: { color: Colors.textMuted },
  dayNumToday: { color: Colors.lightViolet, fontWeight: '900' },

  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: Colors.textSecondary, fontSize: 11, fontWeight: '600' },

  // Error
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
  errorText: { color: Colors.error, fontSize: 13, flex: 1 },

  // Selected date
  selectedCard: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: Spacing.md,
    gap: 4,
  },
  selectedDateText: { color: Colors.lightViolet, fontSize: 12, fontWeight: '700' },
  selectedStatusText: { color: Colors.textPrimary, fontSize: 15, fontWeight: '700' },
});
