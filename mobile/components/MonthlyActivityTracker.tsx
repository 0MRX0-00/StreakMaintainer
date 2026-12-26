import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { CompletionHistoryDTO, DailyActivityItem } from '../services/apiClient';
import { Colors, Fonts, Radii } from './Theme';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const LEVEL_0_BG = '#262235';
const LEVEL_1_BG = '#166534';
const LEVEL_1_BORDER = '#22C55E55';
const LEVEL_2_BG = '#22C55E';
const LEVEL_2_BORDER = '#4ADE80';

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 0;
  return new Date(y, m, 0).getDate();
}

interface MonthlyActivityTrackerProps {
  history: CompletionHistoryDTO | null;
  isLoading?: boolean;
}

export function MonthlyActivityTracker({
  history,
  isLoading = false,
}: MonthlyActivityTrackerProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  useEffect(() => {
    if (!history?.todayKey) return;
    setSelectedDate((prev) =>
      prev && prev.startsWith(history.month) ? prev : history.todayKey
    );
  }, [history?.month, history?.todayKey]);

  const activityMap = useMemo(() => {
    const map = new Map<string, DailyActivityItem>();
    for (const item of history?.dailyActivity ?? []) {
      map.set(item.date, item);
    }
    return map;
  }, [history?.dailyActivity]);

  const completedSet = useMemo(
    () => new Set(history?.completedDates ?? []),
    [history?.completedDates]
  );

  const tiles = useMemo(() => {
    if (!history?.month) return [];
    const count = getDaysInMonth(history.month);
    const list: {
      date: string;
      day: number;
      level: 0 | 1 | 2;
      completedCount: number;
      totalCount: number;
      isToday: boolean;
    }[] = [];

    for (let day = 1; day <= count; day++) {
      const date = `${history.month}-${String(day).padStart(2, '0')}`;
      const activity = activityMap.get(date);
      const completedCount = activity?.completedCount ?? (completedSet.has(date) ? 1 : 0);
      const totalCount = activity?.totalCount ?? history.totalActiveHabits;
      const allCompleted = activity?.allCompleted ?? completedSet.has(date);

      const level: 0 | 1 | 2 = allCompleted ? 2 : completedCount > 0 ? 1 : 0;

      list.push({
        date,
        day,
        level,
        completedCount,
        totalCount,
        isToday: date === history.todayKey,
      });
    }
    return list;
  }, [history, activityMap, completedSet]);

  const selectedTile = useMemo(
    () => tiles.find((t) => t.date === selectedDate) ?? null,
    [tiles, selectedDate]
  );

  function describeTile(): string {
    if (!selectedDate || !history) return 'Tap a day to inspect activity';
    if (selectedTile?.level === 2) {
      return selectedTile.totalCount > 0
        ? `${selectedTile.completedCount}/${selectedTile.totalCount} · All tasks done · Streak day!`
        : 'All tasks done · Streak day!';
    }
    if (selectedTile?.level === 1) {
      return `${selectedTile.completedCount}/${selectedTile.totalCount} tasks done (partial)`;
    }
    if (selectedDate > history.todayKey) return 'Upcoming day';
    if (history.habitCreatedDate && selectedDate < history.habitCreatedDate) {
      return 'Before your first task';
    }
    return 'No tasks completed';
  }

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.monthLabel}>
            {history ? formatMonthLabel(history.month) : 'Current Month'}
          </Text>
          <Text style={styles.streakCount}>
            {history?.streakDaysInMonth ?? 0} streak{' '}
            {(history?.streakDaysInMonth ?? 0) === 1 ? 'day' : 'days'}
          </Text>
        </View>

        <View style={styles.legend}>
          <Text style={styles.legendText}>Less</Text>
          <View style={[styles.legendTile, styles.tileLevel0]} />
          <View style={[styles.legendTile, styles.tileLevel1]} />
          <View style={[styles.legendTile, styles.tileLevel2]} />
          <Text style={styles.legendText}>More</Text>
        </View>
      </View>

      {/* Single-Month Contribution Grid */}
      {isLoading && !history ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={Colors.success} />
        </View>
      ) : (
        <View style={styles.grid}>
          {tiles.map((tile) => {
            const isSelected = tile.date === selectedDate;
            return (
              <Pressable
                key={tile.date}
                onPress={() => setSelectedDate(tile.date)}
                accessibilityLabel={`${tile.date}, ${
                  tile.level === 2
                    ? 'all tasks completed'
                    : tile.level === 1
                      ? `${tile.completedCount} of ${tile.totalCount} tasks completed`
                      : 'no tasks completed'
                }`}
                style={({ pressed }) => [
                  styles.tile,
                  tile.level === 0 && styles.tileLevel0,
                  tile.level === 1 && styles.tileLevel1,
                  tile.level === 2 && styles.tileLevel2,
                  tile.isToday && styles.tileToday,
                  isSelected && styles.tileSelected,
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Text
                  style={[
                    styles.tileDay,
                    tile.level === 2 && styles.tileDayFull,
                    tile.level === 1 && styles.tileDayPartial,
                    tile.isToday && tile.level === 0 && styles.tileDayToday,
                  ]}
                >
                  {tile.day}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Interactive Day Detail Strip */}
      <View style={styles.detailStrip}>
        <Text style={styles.detailDate}>{selectedDate ?? history?.todayKey ?? '—'}</Text>
        <Text
          style={[
            styles.detailStatus,
            selectedTile?.level === 2 && styles.detailStatusFull,
            selectedTile?.level === 1 && styles.detailStatusPartial,
          ]}
          numberOfLines={1}
        >
          {describeTile()}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardBackground,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.lg,
    padding: 14,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleBlock: {
    gap: 2,
    flex: 1,
  },
  monthLabel: {
    color: Colors.textPrimary,
    fontFamily: Fonts.pixel,
    fontSize: 15,
  },
  streakCount: {
    color: Colors.success,
    fontFamily: Fonts.pixel,
    fontSize: 11,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendText: {
    color: Colors.textMuted,
    fontSize: 10,
  },
  legendTile: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
  loaderWrap: {
    paddingVertical: 26,
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tile: {
    width: 28,
    height: 28,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tileLevel0: {
    backgroundColor: LEVEL_0_BG,
  },
  tileLevel1: {
    backgroundColor: LEVEL_1_BG,
    borderColor: LEVEL_1_BORDER,
  },
  tileLevel2: {
    backgroundColor: LEVEL_2_BG,
    borderColor: LEVEL_2_BORDER,
  },
  tileToday: {
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  tileSelected: {
    borderWidth: 2,
    borderColor: Colors.lightViolet,
  },
  tileDay: {
    color: Colors.textMuted,
    fontFamily: Fonts.pixel,
    fontSize: 10,
  },
  tileDayToday: {
    color: Colors.textPrimary,
  },
  tileDayPartial: {
    color: '#BBF7D0',
  },
  tileDayFull: {
    color: '#052E16',
  },
  detailStrip: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  detailDate: {
    color: Colors.lightViolet,
    fontFamily: Fonts.pixel,
    fontSize: 12,
  },
  detailStatus: {
    color: Colors.textSecondary,
    fontSize: 11,
    flex: 1,
    textAlign: 'right',
  },
  detailStatusFull: {
    color: '#4ADE80',
  },
  detailStatusPartial: {
    color: '#86EFAC',
  },
});
