'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DailyLog,
  PersistedStreakState,
  Priority,
  RecurringTemplate,
  ReminderSettings,
  SelectedMonth,
  StreakCelebrationEvent,
  Task,
} from '@/types/streak';
import { localStorageRepository } from '@/lib/storageRepository';
import {
  addDaysToDateKey,
  buildMonthlyTrendSeries,
  buildSingleMonthGrid,
  computeStreakMetrics,
  createEmptyDailyLog,
  getCompletionPercentage,
  getCurrentLocalHHMM,
  getLocalDateKey,
  parseDateKey,
  recomputeDailyLog,
  shiftMonth,
} from '@/lib/streakEngine';

export interface RecentDayItem {
  date: string;
  label: string;
  dayNum: number;
  percentage: number;
  isStreakDay: boolean;
  isToday: boolean;
  totalCount: number;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  time: '20:00',
  soundEnabled: true,
  lastNotifiedDate: null,
};

function createEmptyPersistedState(): PersistedStreakState {
  return {
    version: 1,
    logs: {},
    recurringTemplates: [],
    reminderSettings: { ...DEFAULT_REMINDER_SETTINGS },
  };
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Materializes any missing recurring templates into `targetDateKey` without
 * duplicating `templateId`s and without mutating any historical past logs.
 */
function materializeRecurringForDate(
  state: PersistedStreakState,
  targetDateKey: string,
): { nextState: PersistedStreakState; changed: boolean } {
  if (state.recurringTemplates.length === 0) {
    return { nextState: state, changed: false };
  }

  const existingLog = state.logs[targetDateKey];
  const existingTasks = existingLog?.tasks ?? [];
  const presentTemplateIds = new Set(
    existingTasks
      .map((task) => task.templateId)
      .filter((id): id is string => Boolean(id)),
  );

  const nowIso = new Date().toISOString();
  const additions: Task[] = [];

  for (const template of state.recurringTemplates) {
    if (!presentTemplateIds.has(template.id)) {
      additions.push({
        id: generateId('task'),
        title: template.title,
        completed: false,
        isRecurring: true,
        priority: template.priority,
        createdAt: nowIso,
        templateId: template.id,
      });
    }
  }

  if (additions.length === 0) {
    return { nextState: state, changed: false };
  }

  const updatedLog = recomputeDailyLog(targetDateKey, [...existingTasks, ...additions]);
  return {
    nextState: {
      ...state,
      logs: {
        ...state.logs,
        [targetDateKey]: updatedLog,
      },
    },
    changed: true,
  };
}

function getSelectedMonthFromDateKey(dateKey: string): SelectedMonth {
  const { year, month } = parseDateKey(dateKey);
  return { year, month };
}

function buildRecentDays(
  logs: Record<string, DailyLog>,
  todayKey: string,
  count = 7,
): RecentDayItem[] {
  const items: RecentDayItem[] = [];
  for (let offset = -(count - 1); offset <= 0; offset += 1) {
    const date = addDaysToDateKey(todayKey, offset);
    const { year, month, day } = parseDateKey(date);
    const weekdayIndex = new Date(year, month - 1, day, 12, 0, 0, 0).getDay();
    const log = logs[date];
    const completedCount = log?.completedCount ?? 0;
    const totalCount = log?.totalCount ?? 0;

    items.push({
      date,
      label: WEEKDAY_SHORT[weekdayIndex] ?? '',
      dayNum: day,
      percentage: getCompletionPercentage(completedCount, totalCount),
      isStreakDay: Boolean(log?.isStreakDay),
      isToday: offset === 0,
      totalCount,
    });
  }
  return items;
}

export function useStreakStore() {
  const initialToday = getLocalDateKey();

  const [isHydrated, setIsHydrated] = useState(false);
  const [todayKey, setTodayKey] = useState<string>(initialToday);
  const [selectedMonth, setSelectedMonth] = useState<SelectedMonth>(() =>
    getSelectedMonthFromDateKey(initialToday),
  );
  const [state, setState] = useState<PersistedStreakState>(() =>
    createEmptyPersistedState(),
  );
  const [justEarnedStreakEvent, setJustEarnedStreakEvent] =
    useState<StreakCelebrationEvent | null>(null);
  const [taskPopBurst, setTaskPopBurst] = useState(0);

  const stateRef = useRef<PersistedStreakState>(state);
  const todayKeyRef = useRef<string>(todayKey);
  const selectedMonthRef = useRef<SelectedMonth>(selectedMonth);

  stateRef.current = state;
  todayKeyRef.current = todayKey;
  selectedMonthRef.current = selectedMonth;

  const commitState = useCallback(
    (nextState: PersistedStreakState, persist = true) => {
      stateRef.current = nextState;
      setState(nextState);
      if (persist) {
        localStorageRepository.save(nextState);
      }
    },
    [],
  );

  // Hydrate from localStorage on client mount only (prevents SSR mismatch).
  useEffect(() => {
    const currentToday = getLocalDateKey();
    todayKeyRef.current = currentToday;
    setTodayKey(currentToday);
    setSelectedMonth(getSelectedMonthFromDateKey(currentToday));

    const loaded = localStorageRepository.load();
    if (loaded) {
      const normalized: PersistedStreakState = {
        version: 1,
        logs: loaded.logs ?? {},
        recurringTemplates: loaded.recurringTemplates ?? [],
        reminderSettings: {
          ...DEFAULT_REMINDER_SETTINGS,
          ...loaded.reminderSettings,
        },
      };
      const { nextState, changed } = materializeRecurringForDate(
        normalized,
        currentToday,
      );
      commitState(nextState, changed);
    }

    setIsHydrated(true);
  }, [commitState]);

  // Poll every 30s to detect live midnight rollover in local timezone.
  useEffect(() => {
    if (!isHydrated) return;

    const intervalId = window.setInterval(() => {
      const nextToday = getLocalDateKey();
      const prevToday = todayKeyRef.current;
      if (nextToday === prevToday) return;

      const prevTodayMonth = getSelectedMonthFromDateKey(prevToday);
      const nextTodayMonth = getSelectedMonthFromDateKey(nextToday);

      todayKeyRef.current = nextToday;
      setTodayKey(nextToday);

      if (
        selectedMonthRef.current.year === prevTodayMonth.year &&
        selectedMonthRef.current.month === prevTodayMonth.month
      ) {
        setSelectedMonth(nextTodayMonth);
      }

      const { nextState, changed } = materializeRecurringForDate(
        stateRef.current,
        nextToday,
      );
      if (changed) {
        commitState(nextState, true);
      }
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, [isHydrated, commitState]);

  const addTask = useCallback(
    (title: string, priority: Priority, isRecurring: boolean) => {
      const trimmed = title.trim();
      if (!trimmed) return;

      const prev = stateRef.current;
      const activeDate = todayKeyRef.current;
      const nowIso = new Date().toISOString();

      let templateId: string | undefined;
      let nextTemplates = prev.recurringTemplates;

      if (isRecurring) {
        const newTemplate: RecurringTemplate = {
          id: generateId('tpl'),
          title: trimmed,
          priority,
          createdAt: nowIso,
        };
        templateId = newTemplate.id;
        nextTemplates = [...prev.recurringTemplates, newTemplate];
      }

      const newTask: Task = {
        id: generateId('task'),
        title: trimmed,
        completed: false,
        isRecurring,
        priority,
        createdAt: nowIso,
        ...(templateId ? { templateId } : {}),
      };

      const prevTodayLog = prev.logs[activeDate] ?? createEmptyDailyLog(activeDate);
      const nextTodayLog = recomputeDailyLog(activeDate, [
        ...prevTodayLog.tasks,
        newTask,
      ]);

      commitState({
        ...prev,
        logs: { ...prev.logs, [activeDate]: nextTodayLog },
        recurringTemplates: nextTemplates,
      });

      if (prevTodayLog.isStreakDay && !nextTodayLog.isStreakDay) {
        setJustEarnedStreakEvent(null);
      }
    },
    [commitState],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const activeDate = todayKeyRef.current;
      const prevTodayLog = prev.logs[activeDate];
      if (!prevTodayLog) return;

      const targetTask = prevTodayLog.tasks.find((task) => task.id === id);
      if (!targetTask) return;

      const wasCompleted = targetTask.completed;
      const wasStreakDay = prevTodayLog.isStreakDay;
      const nextTasks = prevTodayLog.tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      );
      const nextTodayLog = recomputeDailyLog(activeDate, nextTasks);
      const nextLogs = { ...prev.logs, [activeDate]: nextTodayLog };

      commitState({
        ...prev,
        logs: nextLogs,
      });

      if (!wasCompleted) {
        setTaskPopBurst((count) => count + 1);
      }

      if (!wasStreakDay && nextTodayLog.isStreakDay) {
        const { year, month } = selectedMonthRef.current;
        const nextMetrics = computeStreakMetrics(nextLogs, activeDate, year, month);
        setJustEarnedStreakEvent({
          count: nextTodayLog.completedCount,
          streak: nextMetrics.currentStreak,
        });
      } else if (wasStreakDay && !nextTodayLog.isStreakDay) {
        setJustEarnedStreakEvent(null);
      }
    },
    [commitState],
  );

  const updateTask = useCallback(
    (id: string, updates: Partial<Pick<Task, 'title' | 'priority'>>) => {
      const prev = stateRef.current;
      const activeDate = todayKeyRef.current;
      const prevTodayLog = prev.logs[activeDate];
      if (!prevTodayLog) return;

      const target = prevTodayLog.tasks.find((task) => task.id === id);
      if (!target) return;

      const nextTitle =
        updates.title !== undefined ? updates.title.trim() : target.title;
      if (!nextTitle) return;

      const nextPriority = updates.priority ?? target.priority;

      const nextTasks = prevTodayLog.tasks.map((task) =>
        task.id === id
          ? { ...task, title: nextTitle, priority: nextPriority }
          : task,
      );
      const nextTodayLog = recomputeDailyLog(activeDate, nextTasks);

      const nextTemplates = target.templateId
        ? prev.recurringTemplates.map((tpl) =>
            tpl.id === target.templateId
              ? { ...tpl, title: nextTitle, priority: nextPriority }
              : tpl,
          )
        : prev.recurringTemplates;

      commitState({
        ...prev,
        logs: { ...prev.logs, [activeDate]: nextTodayLog },
        recurringTemplates: nextTemplates,
      });
    },
    [commitState],
  );

  const deleteTask = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const activeDate = todayKeyRef.current;
      const prevTodayLog = prev.logs[activeDate];
      if (!prevTodayLog) return;

      const target = prevTodayLog.tasks.find((task) => task.id === id);
      if (!target) return;

      const wasStreakDay = prevTodayLog.isStreakDay;
      const nextTasks = prevTodayLog.tasks.filter((task) => task.id !== id);
      const nextTodayLog = recomputeDailyLog(activeDate, nextTasks);
      const nextLogs = { ...prev.logs, [activeDate]: nextTodayLog };

      const nextTemplates = target.templateId
        ? prev.recurringTemplates.filter((tpl) => tpl.id !== target.templateId)
        : prev.recurringTemplates;

      commitState({
        ...prev,
        logs: nextLogs,
        recurringTemplates: nextTemplates,
      });

      if (!wasStreakDay && nextTodayLog.isStreakDay) {
        const { year, month } = selectedMonthRef.current;
        const nextMetrics = computeStreakMetrics(nextLogs, activeDate, year, month);
        setJustEarnedStreakEvent({
          count: nextTodayLog.completedCount,
          streak: nextMetrics.currentStreak,
        });
      } else if (wasStreakDay && !nextTodayLog.isStreakDay) {
        setJustEarnedStreakEvent(null);
      }
    },
    [commitState],
  );

  const toggleTaskRecurring = useCallback(
    (id: string) => {
      const prev = stateRef.current;
      const activeDate = todayKeyRef.current;
      const prevTodayLog = prev.logs[activeDate];
      if (!prevTodayLog) return;

      const target = prevTodayLog.tasks.find((task) => task.id === id);
      if (!target) return;

      let nextTemplates = prev.recurringTemplates;
      let nextTask: Task;

      if (target.isRecurring) {
        if (target.templateId) {
          nextTemplates = prev.recurringTemplates.filter(
            (tpl) => tpl.id !== target.templateId,
          );
        }
        nextTask = {
          ...target,
          isRecurring: false,
          templateId: undefined,
        };
      } else {
        const newTemplate: RecurringTemplate = {
          id: generateId('tpl'),
          title: target.title,
          priority: target.priority,
          createdAt: target.createdAt,
        };
        nextTemplates = [...prev.recurringTemplates, newTemplate];
        nextTask = {
          ...target,
          isRecurring: true,
          templateId: newTemplate.id,
        };
      }

      const nextTasks = prevTodayLog.tasks.map((task) =>
        task.id === id ? nextTask : task,
      );
      const nextTodayLog = recomputeDailyLog(activeDate, nextTasks);

      commitState({
        ...prev,
        logs: { ...prev.logs, [activeDate]: nextTodayLog },
        recurringTemplates: nextTemplates,
      });
    },
    [commitState],
  );

  const prevMonth = useCallback(() => {
    setSelectedMonth((curr) => shiftMonth(curr.year, curr.month, -1));
  }, []);

  const nextMonth = useCallback(() => {
    setSelectedMonth((curr) => shiftMonth(curr.year, curr.month, 1));
  }, []);

  const goToTodayMonth = useCallback(() => {
    setSelectedMonth(getSelectedMonthFromDateKey(todayKeyRef.current));
  }, []);

  const updateReminderSettings = useCallback(
    (partial: Partial<ReminderSettings>) => {
      const prev = stateRef.current;
      const nextSettings: ReminderSettings = {
        ...prev.reminderSettings,
        ...partial,
      };

      const nowHHMM = getCurrentLocalHHMM();
      const timeChangedToUpcoming =
        partial.time !== undefined &&
        partial.time !== prev.reminderSettings.time &&
        TIME_HHMM_REGEX.test(partial.time) &&
        partial.time >= nowHHMM;

      const reenabledForUpcoming =
        partial.enabled === true &&
        !prev.reminderSettings.enabled &&
        TIME_HHMM_REGEX.test(nextSettings.time) &&
        nextSettings.time >= nowHHMM;

      if (
        partial.lastNotifiedDate === undefined &&
        prev.reminderSettings.lastNotifiedDate === todayKeyRef.current &&
        (timeChangedToUpcoming || reenabledForUpcoming)
      ) {
        nextSettings.lastNotifiedDate = null;
      }

      commitState({
        ...prev,
        reminderSettings: nextSettings,
      });
    },
    [commitState],
  );

  const markNotifiedToday = useCallback(() => {
    const prev = stateRef.current;
    const activeDate = todayKeyRef.current;
    if (prev.reminderSettings.lastNotifiedDate === activeDate) return;
    commitState({
      ...prev,
      reminderSettings: {
        ...prev.reminderSettings,
        lastNotifiedDate: activeDate,
      },
    });
  }, [commitState]);

  const clearCelebration = useCallback(() => {
    setJustEarnedStreakEvent(null);
  }, []);

  const todayLog: DailyLog = useMemo(
    () => state.logs[todayKey] ?? createEmptyDailyLog(todayKey),
    [state.logs, todayKey],
  );

  const metrics = useMemo(
    () =>
      computeStreakMetrics(
        state.logs,
        todayKey,
        selectedMonth.year,
        selectedMonth.month,
      ),
    [state.logs, todayKey, selectedMonth.year, selectedMonth.month],
  );

  const monthGrid = useMemo(
    () =>
      buildSingleMonthGrid(
        selectedMonth.year,
        selectedMonth.month,
        state.logs,
        todayKey,
      ),
    [selectedMonth.year, selectedMonth.month, state.logs, todayKey],
  );

  const trendSeries = useMemo(
    () =>
      buildMonthlyTrendSeries(
        selectedMonth.year,
        selectedMonth.month,
        state.logs,
      ),
    [selectedMonth.year, selectedMonth.month, state.logs],
  );

  const recentDays = useMemo(
    () => buildRecentDays(state.logs, todayKey, 7),
    [state.logs, todayKey],
  );

  return {
    isHydrated,
    todayKey,
    selectedMonth,
    todayLog,
    metrics,
    monthGrid,
    trendSeries,
    recentDays,
    reminderSettings: state.reminderSettings,
    justEarnedStreakEvent,
    taskPopBurst,
    addTask,
    toggleTask,
    updateTask,
    deleteTask,
    toggleTaskRecurring,
    prevMonth,
    nextMonth,
    goToTodayMonth,
    updateReminderSettings,
    markNotifiedToday,
    clearCelebration,
  };
}

export type UseStreakStoreReturn = ReturnType<typeof useStreakStore>;
