import type {
  DailyLog,
  PersistedStreakState,
  Priority,
  RecurringTemplate,
  Task,
} from '@/types/streak';
import {
  addDaysToDateKey,
  getLocalDateKey,
  makeMonthDateKey,
  parseDateKey,
  recomputeDailyLog,
  shiftMonth,
} from '@/lib/streakEngine';

interface HabitSeed {
  id: string;
  title: string;
  priority: Priority;
}

const DEMO_HABITS: HabitSeed[] = [
  { id: 'tpl-leetcode', title: 'Solve 1 LeetCode Problem', priority: 'High' },
  { id: 'tpl-read', title: 'Read 20 Pages', priority: 'Medium' },
  { id: 'tpl-workout', title: 'Workout 30m', priority: 'High' },
  { id: 'tpl-deepwork', title: 'Ship Deep Work Block', priority: 'Medium' },
];

const EXTRA_ONE_OFF_TASKS: { title: string; priority: Priority }[] = [
  { title: 'Review PR backlog', priority: 'Low' },
  { title: 'Refactor state selectors', priority: 'Medium' },
  { title: 'Write weekly changelog', priority: 'Low' },
  { title: 'Stretch & mobility flow', priority: 'Low' },
  { title: 'Plan tomorrow priorities', priority: 'Medium' },
];

// Deterministic distribution before the active streak run covering intensities 0, 1, 2, 3, and 4.
// Each value is the fraction of tasks completed: 0 -> 0%, 1 -> 25%, 2 -> 50%, 3 -> 75%, 4 -> 100%, -1 -> empty day.
const COMPLETION_PATTERN = [
  4, 4, 3, 2, 1, 0, 4, 4, 4, 3, -1, 2, 4, 4, 4, 4, 4, 3, 1, 0, 4, 2, 3, 4,
];

const ACTIVE_STREAK_LENGTH = 9;

export function createDemoState(todayKey: string = getLocalDateKey()): PersistedStreakState {
  const { year: todayYear, month: todayMonth } = parseDateKey(todayKey);
  const prevMonth = shiftMonth(todayYear, todayMonth, -1);
  const startDateKey = makeMonthDateKey(prevMonth.year, prevMonth.month, 1);

  const recurringTemplates: RecurringTemplate[] = DEMO_HABITS.map((habit) => ({
    id: habit.id,
    title: habit.title,
    priority: habit.priority,
    createdAt: `${startDateKey}T07:00:00`,
  }));

  const historicalDates: string[] = [];
  let cursor = startDateKey;
  while (cursor < todayKey) {
    historicalDates.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
  }

  const logs: Record<string, DailyLog> = {};
  const streakStartIndex = Math.max(0, historicalDates.length - ACTIVE_STREAK_LENGTH);

  historicalDates.forEach((dateKey, index) => {
    const isInCurrentStreak = index >= streakStartIndex;
    const slot = isInCurrentStreak ? 4 : COMPLETION_PATTERN[index % COMPLETION_PATTERN.length];

    if (slot === -1) {
      logs[dateKey] = recomputeDailyLog(dateKey, []);
      return;
    }

    const tasks: Task[] = DEMO_HABITS.map((habit, habitIdx) => ({
      id: `demo-${dateKey}-${habitIdx}`,
      title: habit.title,
      completed: habitIdx < slot,
      isRecurring: true,
      priority: habit.priority,
      createdAt: `${dateKey}T07:30:00`,
      templateId: habit.id,
    }));

    // Sprinkle occasional one-off tasks on streak days for realistic variety
    if (index % 5 === 2) {
      const extra = EXTRA_ONE_OFF_TASKS[index % EXTRA_ONE_OFF_TASKS.length];
      tasks.push({
        id: `demo-${dateKey}-extra`,
        title: extra.title,
        completed: slot === 4,
        isRecurring: false,
        priority: extra.priority,
        createdAt: `${dateKey}T13:00:00`,
      });
    }

    logs[dateKey] = recomputeDailyLog(dateKey, tasks);
  });

  // Seed today with 2 of 4 recurring tasks completed so today starts in Pending state.
  const todayTasks: Task[] = DEMO_HABITS.map((habit, habitIdx) => ({
    id: `demo-${todayKey}-${habitIdx}`,
    title: habit.title,
    completed: habitIdx < 2,
    isRecurring: true,
    priority: habit.priority,
    createdAt: `${todayKey}T08:00:00`,
    templateId: habit.id,
  }));
  logs[todayKey] = recomputeDailyLog(todayKey, todayTasks);

  return {
    version: 1,
    logs,
    recurringTemplates,
    reminderSettings: {
      enabled: false,
      time: '20:00',
      soundEnabled: true,
      lastNotifiedDate: null,
    },
  };
}
