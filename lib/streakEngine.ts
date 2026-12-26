import type {
  DailyLog,
  IntensityLevel,
  MonthGridCell,
  ReminderSettings,
  SelectedMonth,
  StreakMetrics,
  StreakState,
  Task,
  TrendPoint,
} from '@/types/streak';

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const MONTH_FULL_NAMES = [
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
] as const;

const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Formats a Date into local timezone `YYYY-MM-DD`.
 * Never uses `toISOString()` to avoid UTC day-shift bugs.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function isValidDateKey(dateKey: string): boolean {
  if (!DATE_KEY_REGEX.test(dateKey)) return false;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (m < 1 || m > 12) return false;
  const maxDay = getDaysInMonth(y, m);
  return d >= 1 && d <= maxDay;
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  if (!DATE_KEY_REGEX.test(dateKey)) {
    throw new Error(`Invalid dateKey format: "${dateKey}". Expected YYYY-MM-DD.`);
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  return { year, month, day };
}

/**
 * DST-safe day addition using local noon (`12:00:00`) so spring-forward/fall-back
 * transitions never shift the calendar date.
 */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const { year, month, day } = parseDateKey(dateKey);
  const anchor = new Date(year, month - 1, day + deltaDays, 12, 0, 0, 0);
  return getLocalDateKey(anchor);
}

/**
 * Returns the number of days in a 1-indexed month (1..12), handling leap years.
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function shiftMonth(year: number, month: number, deltaMonths: number): SelectedMonth {
  const totalMonths = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

export function formatMonthYear(year: number, month: number): string {
  const name = MONTH_FULL_NAMES[month - 1] ?? MONTH_FULL_NAMES[0];
  return `${name} ${year}`;
}

export function formatDisplayDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const shortName = MONTH_SHORT_NAMES[month - 1] ?? MONTH_SHORT_NAMES[0];
  return `${shortName} ${day}, ${year}`;
}

export function formatTime12h(timeHHMM: string): string {
  const match = TIME_HHMM_REGEX.exec(timeHHMM.trim());
  if (!match) return timeHHMM;
  const hours24 = Number(match[1]);
  const minutes = match[2];
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
}

export function getCurrentLocalHHMM(date: Date = new Date()): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    tasks: [],
    completedCount: 0,
    totalCount: 0,
    isStreakDay: false,
  };
}

export function recomputeDailyLog(date: string, tasks: Task[]): DailyLog {
  const totalCount = tasks.length;
  const completedCount = tasks.reduce((acc, task) => acc + (task.completed ? 1 : 0), 0);
  const isStreakDay = totalCount > 0 && completedCount === totalCount;
  return {
    date,
    tasks,
    completedCount,
    totalCount,
    isStreakDay,
  };
}

export function getCompletionPercentage(completedCount: number, totalCount: number): number {
  if (totalCount <= 0) return 0;
  const raw = Math.round((completedCount / totalCount) * 100);
  return Math.max(0, Math.min(100, raw));
}

/**
 * 5-level heatmap intensity scale:
 * - 0: empty day or 0 completed
 * - 1: 1–33% (or any >0 partial completion rounding to 0%)
 * - 2: 34–66%
 * - 3: 67–99% (including partial completions rounding to 100%)
 * - 4: 100% Streak Day
 */
export function getIntensityLevel(completedCount: number, totalCount: number): IntensityLevel {
  if (totalCount <= 0 || completedCount <= 0) return 0;
  if (completedCount >= totalCount) return 4;
  const pct = getCompletionPercentage(completedCount, totalCount);
  if (pct <= 33) return 1;
  if (pct <= 66) return 2;
  return 3;
}

export function makeMonthDateKey(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function computeStreakMetrics(
  logs: Record<string, DailyLog>,
  todayKey: string,
  selectedYear: number,
  selectedMonth: number,
): StreakMetrics {
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const isTodayStreak = Boolean(logs[todayKey]?.isStreakDay);
  const isYesterdayStreak = Boolean(logs[yesterdayKey]?.isStreakDay);

  let streakState: StreakState = 'broken';
  if (isTodayStreak) {
    streakState = 'active';
  } else if (isYesterdayStreak) {
    streakState = 'pending';
  }

  let currentStreak = 0;
  if (streakState !== 'broken') {
    let cursor = streakState === 'active' ? todayKey : yesterdayKey;
    while (logs[cursor]?.isStreakDay) {
      currentStreak += 1;
      cursor = addDaysToDateKey(cursor, -1);
    }
  }

  const streakDates = Object.keys(logs)
    .filter((key) => isValidDateKey(key) && logs[key]?.isStreakDay)
    .sort();

  let maxStreak = 0;
  let runningStreak = 0;
  let prevDate: string | null = null;

  for (const dateKey of streakDates) {
    if (prevDate !== null && addDaysToDateKey(prevDate, 1) === dateKey) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > maxStreak) {
      maxStreak = runningStreak;
    }
    prevDate = dateKey;
  }

  const lastCompletedDate =
    streakDates.length > 0 ? streakDates[streakDates.length - 1] : null;

  const daysInSelectedMonth = getDaysInMonth(selectedYear, selectedMonth);
  let monthlyStreakDays = 0;
  let activeDaysInMonth = 0;
  let percentageSum = 0;

  for (let day = 1; day <= daysInSelectedMonth; day += 1) {
    const key = makeMonthDateKey(selectedYear, selectedMonth, day);
    const log = logs[key];
    if (!log) continue;
    if (log.isStreakDay) {
      monthlyStreakDays += 1;
    }
    if (log.totalCount > 0) {
      activeDaysInMonth += 1;
      percentageSum += getCompletionPercentage(log.completedCount, log.totalCount);
    }
  }

  const monthlyCompletionRate =
    activeDaysInMonth > 0 ? Math.round(percentageSum / activeDaysInMonth) : 0;

  return {
    currentStreak,
    maxStreak,
    monthlyStreakDays,
    monthlyCompletionRate,
    lastCompletedDate,
    streakState,
    daysInSelectedMonth,
  };
}

function createNullGridCell(): MonthGridCell {
  return {
    date: null,
    day: null,
    completedCount: 0,
    totalCount: 0,
    percentage: 0,
    intensity: 0,
    isStreakDay: false,
    isToday: false,
    isFuture: false,
  };
}

/**
 * Builds a Sun–Sat 7-column aligned calendar grid for a single month.
 */
export function buildSingleMonthGrid(
  year: number,
  month: number,
  logs: Record<string, DailyLog>,
  todayKey: string,
): MonthGridCell[] {
  const daysInMonth = getDaysInMonth(year, month);
  const firstWeekday = new Date(year, month - 1, 1, 12, 0, 0, 0).getDay();
  const cells: MonthGridCell[] = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(createNullGridCell());
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateKey = makeMonthDateKey(year, month, day);
    const log = logs[dateKey];
    const completedCount = log?.completedCount ?? 0;
    const totalCount = log?.totalCount ?? 0;
    const percentage = getCompletionPercentage(completedCount, totalCount);
    const intensity = getIntensityLevel(completedCount, totalCount);
    const isStreakDay = Boolean(log?.isStreakDay);

    cells.push({
      date: dateKey,
      day,
      completedCount,
      totalCount,
      percentage,
      intensity,
      isStreakDay,
      isToday: dateKey === todayKey,
      isFuture: dateKey > todayKey,
    });
  }

  const remainder = cells.length % 7;
  if (remainder !== 0) {
    const trailingCount = 7 - remainder;
    for (let i = 0; i < trailingCount; i += 1) {
      cells.push(createNullGridCell());
    }
  }

  return cells;
}

export function buildMonthlyTrendSeries(
  year: number,
  month: number,
  logs: Record<string, DailyLog>,
): TrendPoint[] {
  const daysInMonth = getDaysInMonth(year, month);
  const series: TrendPoint[] = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = makeMonthDateKey(year, month, day);
    const log = logs[date];
    const completedCount = log?.completedCount ?? 0;
    const totalCount = log?.totalCount ?? 0;
    series.push({
      day,
      date,
      percentage: getCompletionPercentage(completedCount, totalCount),
      completedCount,
      totalCount,
      isStreakDay: Boolean(log?.isStreakDay),
    });
  }

  return series;
}

export interface ScheduledReminderEntry {
  id: number;
  dateKey: string;
  fireAt: Date;
  title: string;
  body: string;
}

export function buildUpcomingReminderSchedule(
  settings: ReminderSettings,
  todayLog: DailyLog,
  metrics: StreakMetrics,
  nowDate: Date = new Date(),
  daysAhead: number = 7,
): ScheduledReminderEntry[] {
  if (!settings.enabled) return [];
  const match = TIME_HHMM_REGEX.exec(settings.time);
  if (!match) return [];
  if (daysAhead <= 0) return [];

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const todayKey = getLocalDateKey(nowDate);
  const nowThreshold = nowDate.getTime() + 1000;
  const entries: ScheduledReminderEntry[] = [];

  for (let offset = 0; offset < daysAhead; offset += 1) {
    const dateKey = offset === 0 ? todayKey : addDaysToDateKey(todayKey, offset);
    const { year, month, day } = parseDateKey(dateKey);
    const fireAt = new Date(year, month - 1, day, hour, minute, 0, 0);

    if (offset === 0) {
      if (todayLog.isStreakDay) continue;
      if (settings.lastNotifiedDate === todayKey) continue;
      if (fireAt.getTime() <= nowThreshold) continue;

      const message = getReminderMessage(metrics, todayLog);
      entries.push({
        id: 1001 + offset,
        dateKey,
        fireAt,
        title: message.title,
        body: message.body,
      });
      continue;
    }

    if (fireAt.getTime() <= nowThreshold) continue;

    const hasMomentum = metrics.currentStreak > 0 || todayLog.isStreakDay;
    let title: string;
    let body: string;

    if (offset === 1 && todayLog.isStreakDay && metrics.currentStreak > 0) {
      title = `Protect your ${metrics.currentStreak}-day streak!`;
      body =
        'Complete all of today’s tasks before midnight to keep your flame alive.';
    } else if (hasMomentum) {
      title = 'Keep your streak alive!';
      body =
        'Complete all of today’s tasks before midnight to protect your flame and lock in another Streak Day.';
    } else {
      title = 'Daily check-in: ignite a streak';
      body =
        'Add and finish all of today’s tasks to earn a Streak Day and build momentum.';
    }

    entries.push({
      id: 1001 + offset,
      dateKey,
      fireAt,
      title,
      body,
    });
  }

  return entries;
}

export function shouldTriggerReminder(
  settings: ReminderSettings,
  todayLog: DailyLog,
  nowDate: Date = new Date(),
): boolean {
  if (!settings.enabled) return false;
  if (!TIME_HHMM_REGEX.test(settings.time)) return false;
  const todayKey = getLocalDateKey(nowDate);
  if (settings.lastNotifiedDate === todayKey) return false;
  if (todayLog.isStreakDay) return false;
  const currentHHMM = getCurrentLocalHHMM(nowDate);
  return currentHHMM >= settings.time;
}

export function getReminderMessage(
  metrics: StreakMetrics,
  todayLog: DailyLog,
): { title: string; body: string } {
  const remaining = Math.max(0, todayLog.totalCount - todayLog.completedCount);

  if (todayLog.isStreakDay) {
    const streakLabel =
      metrics.currentStreak > 0 ? `${metrics.currentStreak}-day` : 'daily';
    return {
      title: 'Streak already secured today!',
      body: `You completed ${todayLog.completedCount}/${todayLog.totalCount} tasks and locked in your ${streakLabel} streak.`,
    };
  }

  if (todayLog.totalCount === 0) {
    if (metrics.streakState === 'pending' && metrics.currentStreak > 0) {
      return {
        title: `Protect your ${metrics.currentStreak}-day streak!`,
        body: 'No tasks are logged for today yet. Add at least one task and finish it to keep the flame alive.',
      };
    }
    return {
      title: 'Ready to ignite a streak?',
      body: 'Add your tasks for today and complete them all to earn a Streak Day.',
    };
  }

  const taskWord = remaining === 1 ? 'task' : 'tasks';
  if (metrics.streakState === 'pending' && metrics.currentStreak > 0) {
    return {
      title: `Save your ${metrics.currentStreak}-day streak!`,
      body: `${remaining} ${taskWord} remaining today (${todayLog.completedCount}/${todayLog.totalCount} done). Finish all tasks to keep your streak alive.`,
    };
  }

  return {
    title: 'Daily check-in: finish strong',
    body: `You have ${remaining} ${taskWord} left today (${todayLog.completedCount}/${todayLog.totalCount} done). Complete them all to start your streak.`,
  };
}
