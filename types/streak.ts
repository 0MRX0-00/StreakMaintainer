export type Priority = 'Low' | 'Medium' | 'High';

export type StreakState = 'active' | 'pending' | 'broken';

export type IntensityLevel = 0 | 1 | 2 | 3 | 4;

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  isRecurring: boolean;
  priority: Priority;
  createdAt: string;
  templateId?: string;
}

export interface RecurringTemplate {
  id: string;
  title: string;
  priority: Priority;
  createdAt: string;
}

export interface DailyLog {
  date: string;
  tasks: Task[];
  completedCount: number;
  totalCount: number;
  isStreakDay: boolean;
}

export interface StreakMetrics {
  currentStreak: number;
  maxStreak: number;
  monthlyStreakDays: number;
  monthlyCompletionRate: number;
  lastCompletedDate: string | null;
  streakState: StreakState;
  daysInSelectedMonth: number;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string;
  soundEnabled: boolean;
  lastNotifiedDate: string | null;
}

export interface MonthGridCell {
  date: string | null;
  day: number | null;
  completedCount: number;
  totalCount: number;
  percentage: number;
  intensity: IntensityLevel;
  isStreakDay: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface TrendPoint {
  day: number;
  date: string;
  percentage: number;
  completedCount: number;
  totalCount: number;
  isStreakDay: boolean;
}

export interface PersistedStreakState {
  version: 1;
  logs: Record<string, DailyLog>;
  recurringTemplates: RecurringTemplate[];
  reminderSettings: ReminderSettings;
}

export interface SelectedMonth {
  year: number;
  month: number;
}

export interface StreakCelebrationEvent {
  count: number;
  streak: number;
}

export interface ReminderBanner {
  title: string;
  body: string;
  isTest: boolean;
}

export type ReminderPermissionStatus =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export type ExactAlarmStatus = 'granted' | 'denied' | 'not-applicable';

export interface ReminderRuntimeInfo {
  platform: 'android' | 'ios' | 'web';
  isNative: boolean;
  exactAlarmStatus: ExactAlarmStatus;
  nextScheduledLabel: string | null;
  scheduledCount: number;
}
