import { describe, expect, it, vi } from 'vitest';
import type { DailyLog, ReminderSettings, StreakMetrics, Task } from '@/types/streak';
import {
  addDaysToDateKey,
  buildMonthlyTrendSeries,
  buildSingleMonthGrid,
  buildUpcomingReminderSchedule,
  computeStreakMetrics,
  formatDisplayDate,
  formatMonthYear,
  formatTime12h,
  getCompletionPercentage,
  getCurrentLocalHHMM,
  getDaysInMonth,
  getIntensityLevel,
  getLocalDateKey,
  getReminderMessage,
  parseDateKey,
  recomputeDailyLog,
  shiftMonth,
  shouldTriggerReminder,
} from '@/lib/streakEngine';

function makeTask(id: string, completed: boolean, title = `Task ${id}`): Task {
  return {
    id,
    title,
    completed,
    isRecurring: false,
    priority: 'Medium',
    createdAt: '2026-12-01T09:00:00',
  };
}

function makeStreakDay(date: string): DailyLog {
  return recomputeDailyLog(date, [makeTask(`${date}-1`, true)]);
}

function makePartialDay(date: string, completed: number, total: number): DailyLog {
  const tasks: Task[] = Array.from({ length: total }, (_, idx) =>
    makeTask(`${date}-${idx}`, idx < completed),
  );
  return recomputeDailyLog(date, tasks);
}

describe('local date utilities', () => {
  it('formats local date keys without UTC conversion', () => {
    const lateNightLocal = new Date(2026, 11, 31, 23, 59, 59);
    expect(getLocalDateKey(lateNightLocal)).toBe('2026-12-31');

    const earlyMorningLocal = new Date(2026, 0, 1, 0, 5, 0);
    expect(getLocalDateKey(earlyMorningLocal)).toBe('2026-01-01');
  });

  it('parses date keys and formats display labels', () => {
    expect(parseDateKey('2026-12-26')).toEqual({ year: 2026, month: 12, day: 26 });
    expect(formatMonthYear(2026, 12)).toBe('December 2026');
    expect(formatDisplayDate('2026-12-26')).toBe('Dec 26, 2026');
    expect(formatTime12h('20:30')).toBe('8:30 PM');
    expect(formatTime12h('00:05')).toBe('12:05 AM');
    expect(formatTime12h('12:00')).toBe('12:00 PM');
    expect(formatTime12h('09:15')).toBe('9:15 AM');
    expect(getCurrentLocalHHMM(new Date(2026, 11, 26, 8, 7, 0))).toBe('08:07');
  });

  it('adds days safely across DST, month, and year boundaries', () => {
    expect(addDaysToDateKey('2026-03-07', 2)).toBe('2026-03-09');
    expect(addDaysToDateKey('2026-11-01', 1)).toBe('2026-11-02');
    expect(addDaysToDateKey('2026-11-02', -1)).toBe('2026-11-01');
    expect(addDaysToDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDateKey('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDaysToDateKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysToDateKey('2026-02-28', 1)).toBe('2026-03-01');
  });

  it('handles month lengths including leap years and month shifting', () => {
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2026, 2)).toBe(28);
    expect(getDaysInMonth(2026, 4)).toBe(30);
    expect(getDaysInMonth(2026, 12)).toBe(31);

    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 3, -14)).toEqual({ year: 2025, month: 1 });
  });
});

describe('all-or-nothing streak rules', () => {
  it('guards 0-task days from counting as streak days', () => {
    const emptyLog = recomputeDailyLog('2026-12-26', []);
    expect(emptyLog.totalCount).toBe(0);
    expect(emptyLog.completedCount).toBe(0);
    expect(emptyLog.isStreakDay).toBe(false);
    expect(getCompletionPercentage(0, 0)).toBe(0);
    expect(getIntensityLevel(0, 0)).toBe(0);
  });

  it('requires 100% completion to earn a streak day', () => {
    const partial = makePartialDay('2026-12-26', 2, 3);
    expect(partial.isStreakDay).toBe(false);

    const complete = makePartialDay('2026-12-26', 3, 3);
    expect(complete.isStreakDay).toBe(true);
  });

  it('reverts active to pending or broken when an incomplete task is added after 100%', () => {
    const yesterday = makeStreakDay('2026-12-25');
    const todayComplete = makePartialDay('2026-12-26', 2, 2);

    const activeMetrics = computeStreakMetrics(
      { '2026-12-25': yesterday, '2026-12-26': todayComplete },
      '2026-12-26',
      2026,
      12,
    );
    expect(activeMetrics.streakState).toBe('active');
    expect(activeMetrics.currentStreak).toBe(2);

    const todayWithExtra = recomputeDailyLog('2026-12-26', [
      ...todayComplete.tasks,
      makeTask('extra', false),
    ]);

    const pendingMetrics = computeStreakMetrics(
      { '2026-12-25': yesterday, '2026-12-26': todayWithExtra },
      '2026-12-26',
      2026,
      12,
    );
    expect(pendingMetrics.streakState).toBe('pending');
    expect(pendingMetrics.currentStreak).toBe(1);

    const brokenMetrics = computeStreakMetrics(
      { '2026-12-26': todayWithExtra },
      '2026-12-26',
      2026,
      12,
    );
    expect(brokenMetrics.streakState).toBe('broken');
    expect(brokenMetrics.currentStreak).toBe(0);
  });

  it('earns streak when deleting the last incomplete task', () => {
    const tasks = [makeTask('a', true), makeTask('b', false)];
    const beforeDelete = recomputeDailyLog('2026-12-26', tasks);
    expect(beforeDelete.isStreakDay).toBe(false);

    const afterDelete = recomputeDailyLog(
      '2026-12-26',
      tasks.filter((t) => t.id !== 'b'),
    );
    expect(afterDelete.isStreakDay).toBe(true);
    expect(afterDelete.completedCount).toBe(1);
    expect(afterDelete.totalCount).toBe(1);
  });

  it('is idempotent across uncheck and recheck', () => {
    const base = [makeTask('a', true), makeTask('b', true)];
    const earned = recomputeDailyLog('2026-12-26', base);
    const unchecked = recomputeDailyLog('2026-12-26', [
      base[0],
      { ...base[1], completed: false },
    ]);
    const rechecked = recomputeDailyLog('2026-12-26', [
      base[0],
      { ...base[1], completed: true },
    ]);

    expect(earned.isStreakDay).toBe(true);
    expect(unchecked.isStreakDay).toBe(false);
    expect(rechecked).toEqual(earned);
  });
});

describe('streak metrics across boundaries', () => {
  it('computes currentStreak and maxStreak across month and year boundaries with missed-day reset', () => {
    const logs: Record<string, DailyLog> = {
      // Earlier 5-day run spanning Nov -> Dec 2025
      '2025-11-29': makeStreakDay('2025-11-29'),
      '2025-11-30': makeStreakDay('2025-11-30'),
      '2025-12-01': makeStreakDay('2025-12-01'),
      '2025-12-02': makeStreakDay('2025-12-02'),
      '2025-12-03': makeStreakDay('2025-12-03'),
      // Missed Dec 4 (partial)
      '2025-12-04': makePartialDay('2025-12-04', 1, 2),
      // Current 3-day run spanning 2025 -> 2026 ending on Jan 1 (today pending on Jan 2)
      '2025-12-30': makeStreakDay('2025-12-30'),
      '2025-12-31': makeStreakDay('2025-12-31'),
      '2026-01-01': makeStreakDay('2026-01-01'),
      '2026-01-02': makePartialDay('2026-01-02', 0, 2),
    };

    const metrics = computeStreakMetrics(logs, '2026-01-02', 2026, 1);
    expect(metrics.streakState).toBe('pending');
    expect(metrics.currentStreak).toBe(3);
    expect(metrics.maxStreak).toBe(5);
    expect(metrics.lastCompletedDate).toBe('2026-01-01');
    expect(metrics.monthlyStreakDays).toBe(1);
    expect(metrics.monthlyCompletionRate).toBe(50);
    expect(metrics.daysInSelectedMonth).toBe(31);
  });

  it('computes monthlyCompletionRate only over days with tasks', () => {
    const logs: Record<string, DailyLog> = {
      '2026-04-01': makePartialDay('2026-04-01', 4, 4), // 100%
      '2026-04-02': recomputeDailyLog('2026-04-02', []), // ignored (0 tasks)
      '2026-04-03': makePartialDay('2026-04-03', 1, 2), // 50%
      '2026-04-04': makePartialDay('2026-04-04', 0, 2), // 0%
    };

    const metrics = computeStreakMetrics(logs, '2026-04-04', 2026, 4);
    expect(metrics.monthlyStreakDays).toBe(1);
    expect(metrics.monthlyCompletionRate).toBe(50); // (100 + 50 + 0) / 3
  });

  it('returns 0 monthlyCompletionRate when selected month has no tasks', () => {
    const metrics = computeStreakMetrics({}, '2026-04-10', 2026, 4);
    expect(metrics.streakState).toBe('broken');
    expect(metrics.currentStreak).toBe(0);
    expect(metrics.maxStreak).toBe(0);
    expect(metrics.monthlyStreakDays).toBe(0);
    expect(metrics.monthlyCompletionRate).toBe(0);
    expect(metrics.lastCompletedDate).toBeNull();
  });
});

describe('intensity scale', () => {
  it('maps completion fractions to the 5 intensity levels accurately', () => {
    expect(getIntensityLevel(0, 0)).toBe(0);
    expect(getIntensityLevel(0, 4)).toBe(0);
    expect(getIntensityLevel(1, 4)).toBe(1); // 25%
    expect(getIntensityLevel(1, 3)).toBe(1); // 33%
    expect(getIntensityLevel(1, 300)).toBe(1); // >0 rounding to 0%
    expect(getIntensityLevel(34, 100)).toBe(2); // 34%
    expect(getIntensityLevel(2, 4)).toBe(2); // 50%
    expect(getIntensityLevel(2, 3)).toBe(3); // 67%
    expect(getIntensityLevel(3, 4)).toBe(3); // 75%
    expect(getIntensityLevel(299, 300)).toBe(3); // <100% rounding to 100%
    expect(getIntensityLevel(4, 4)).toBe(4); // 100% Streak Day
  });
});

describe('single-month grid & trend series', () => {
  it('aligns Feb 2024 (leap 29d) and Feb 2026 (28d) to Sun–Sat multiples of 7', () => {
    const feb2024Grid = buildSingleMonthGrid(2024, 2, {}, '2024-02-15');
    expect(feb2024Grid.length % 7).toBe(0);
    const feb2024Days = feb2024Grid.filter((c) => c.day !== null);
    expect(feb2024Days).toHaveLength(29);
    // Feb 1, 2024 is Thursday (index 4)
    expect(feb2024Grid.slice(0, 4).every((c) => c.date === null)).toBe(true);
    expect(feb2024Grid[4].date).toBe('2024-02-01');
    expect(feb2024Days.find((c) => c.date === '2024-02-15')?.isToday).toBe(true);
    expect(feb2024Days.find((c) => c.date === '2024-02-16')?.isFuture).toBe(true);
    expect(feb2024Days.find((c) => c.date === '2024-02-14')?.isFuture).toBe(false);

    const feb2026Grid = buildSingleMonthGrid(2026, 2, {}, '2026-02-01');
    expect(feb2026Grid.length % 7).toBe(0);
    expect(feb2026Grid.filter((c) => c.day !== null)).toHaveLength(28);
    // Feb 1, 2026 is Sunday (index 0)
    expect(feb2026Grid[0].date).toBe('2026-02-01');
    expect(feb2026Grid).toHaveLength(28);
  });

  it('pads 30-day and 31-day months properly and builds trend points', () => {
    const apr2026Grid = buildSingleMonthGrid(2026, 4, {}, '2026-04-10');
    expect(apr2026Grid.length % 7).toBe(0);
    expect(apr2026Grid.filter((c) => c.day !== null)).toHaveLength(30);

    const dec2026Logs: Record<string, DailyLog> = {
      '2026-12-01': makeStreakDay('2026-12-01'),
      '2026-12-02': makePartialDay('2026-12-02', 1, 4),
    };
    const dec2026Grid = buildSingleMonthGrid(2026, 12, dec2026Logs, '2026-12-26');
    expect(dec2026Grid.length % 7).toBe(0);
    expect(dec2026Grid.filter((c) => c.day !== null)).toHaveLength(31);

    const trend = buildMonthlyTrendSeries(2026, 12, dec2026Logs);
    expect(trend).toHaveLength(31);
    expect(trend[0]).toEqual({
      day: 1,
      date: '2026-12-01',
      percentage: 100,
      completedCount: 1,
      totalCount: 1,
      isStreakDay: true,
    });
    expect(trend[1]).toEqual({
      day: 2,
      date: '2026-12-02',
      percentage: 25,
      completedCount: 1,
      totalCount: 4,
      isStreakDay: false,
    });
    expect(trend[2].percentage).toBe(0);
  });
});

describe('smart reminders', () => {
  const baseSettings: ReminderSettings = {
    enabled: true,
    time: '20:00',
    soundEnabled: true,
    lastNotifiedDate: null,
  };

  it('triggers only when enabled, time reached, not yet notified, and not 100% complete', () => {
    const incompleteToday = makePartialDay('2026-12-26', 1, 3);
    const completeToday = makePartialDay('2026-12-26', 3, 3);

    const beforeTime = new Date(2026, 11, 26, 19, 59, 0);
    const atTime = new Date(2026, 11, 26, 20, 0, 0);
    const afterTime = new Date(2026, 11, 26, 21, 15, 0);

    expect(shouldTriggerReminder(baseSettings, incompleteToday, beforeTime)).toBe(false);
    expect(shouldTriggerReminder(baseSettings, incompleteToday, atTime)).toBe(true);
    expect(shouldTriggerReminder(baseSettings, incompleteToday, afterTime)).toBe(true);

    // Disabled
    expect(
      shouldTriggerReminder({ ...baseSettings, enabled: false }, incompleteToday, afterTime),
    ).toBe(false);

    // Smart suppression at 100%
    expect(shouldTriggerReminder(baseSettings, completeToday, afterTime)).toBe(false);

    // Once-per-day guard
    expect(
      shouldTriggerReminder(
        { ...baseSettings, lastNotifiedDate: '2026-12-26' },
        incompleteToday,
        afterTime,
      ),
    ).toBe(false);

    // Next day resets guard
    const nextDay = new Date(2026, 11, 27, 20, 5, 0);
    expect(
      shouldTriggerReminder(
        { ...baseSettings, lastNotifiedDate: '2026-12-26' },
        makePartialDay('2026-12-27', 0, 2),
        nextDay,
      ),
    ).toBe(true);
  });

  it('crafts contextual reminder messages', () => {
    const todayPending = makePartialDay('2026-12-26', 2, 4);
    const msg = getReminderMessage(
      {
        currentStreak: 9,
        maxStreak: 9,
        monthlyStreakDays: 12,
        monthlyCompletionRate: 78,
        lastCompletedDate: '2026-12-25',
        streakState: 'pending',
        daysInSelectedMonth: 31,
      },
      todayPending,
    );
    expect(msg.title).toContain('9-day');
    expect(msg.body).toContain('2 tasks remaining');
  });

  it('guards invalid times and exact-minute edge cases in shouldTriggerReminder', () => {
    const incompleteToday = makePartialDay('2026-12-26', 0, 2);
    const exactTime = new Date(2026, 11, 26, 20, 0, 0);
    const oneMinuteBefore = new Date(2026, 11, 26, 19, 59, 59);

    expect(shouldTriggerReminder(baseSettings, incompleteToday, oneMinuteBefore)).toBe(
      false,
    );
    expect(shouldTriggerReminder(baseSettings, incompleteToday, exactTime)).toBe(true);

    // Invalid time formats never trigger
    expect(
      shouldTriggerReminder({ ...baseSettings, time: '' }, incompleteToday, exactTime),
    ).toBe(false);
    expect(
      shouldTriggerReminder({ ...baseSettings, time: '25:00' }, incompleteToday, exactTime),
    ).toBe(false);
    expect(
      shouldTriggerReminder({ ...baseSettings, time: '8:00' }, incompleteToday, exactTime),
    ).toBe(false);
    expect(
      shouldTriggerReminder({ ...baseSettings, time: '20:60' }, incompleteToday, exactTime),
    ).toBe(false);
  });

  it('builds a rolling 7-day schedule with exact IDs and smart today skipping', () => {
    const baseMetrics: StreakMetrics = {
      currentStreak: 5,
      maxStreak: 10,
      monthlyStreakDays: 12,
      monthlyCompletionRate: 80,
      lastCompletedDate: '2026-12-25',
      streakState: 'pending',
      daysInSelectedMonth: 31,
    };
    const incompleteToday = makePartialDay('2026-12-26', 1, 3);
    const completeToday = makePartialDay('2026-12-26', 3, 3);
    const morningNow = new Date(2026, 11, 26, 10, 0, 0);
    const eveningPastNow = new Date(2026, 11, 26, 20, 0, 0);

    // Disabled returns empty
    expect(
      buildUpcomingReminderSchedule(
        { ...baseSettings, enabled: false },
        incompleteToday,
        baseMetrics,
        morningNow,
      ),
    ).toEqual([]);

    // Invalid time returns empty
    expect(
      buildUpcomingReminderSchedule(
        { ...baseSettings, time: '99:00' },
        incompleteToday,
        baseMetrics,
        morningNow,
      ),
    ).toEqual([]);
    expect(
      buildUpcomingReminderSchedule(
        { ...baseSettings, time: '8:00' },
        incompleteToday,
        baseMetrics,
        morningNow,
      ),
    ).toEqual([]);

    // Incomplete today with future time schedules IDs 1001..1007 across year boundary
    const fullSchedule = buildUpcomingReminderSchedule(
      baseSettings,
      incompleteToday,
      baseMetrics,
      morningNow,
    );
    expect(fullSchedule).toHaveLength(7);
    expect(fullSchedule.map((item) => item.id)).toEqual([
      1001, 1002, 1003, 1004, 1005, 1006, 1007,
    ]);
    expect(fullSchedule[0].dateKey).toBe('2026-12-26');
    expect(fullSchedule[0].title).toBe(
      getReminderMessage(baseMetrics, incompleteToday).title,
    );
    expect(fullSchedule[0].body).toBe(
      getReminderMessage(baseMetrics, incompleteToday).body,
    );
    expect(fullSchedule[0].fireAt.getHours()).toBe(20);
    expect(fullSchedule[0].fireAt.getMinutes()).toBe(0);
    expect(fullSchedule[6].dateKey).toBe('2027-01-01');

    // Past time (or within 1s) skips offset 0 and keeps days 1..6 (1002..1007)
    const pastSchedule = buildUpcomingReminderSchedule(
      baseSettings,
      incompleteToday,
      baseMetrics,
      eveningPastNow,
    );
    expect(pastSchedule).toHaveLength(6);
    expect(pastSchedule.map((item) => item.id)).toEqual([
      1002, 1003, 1004, 1005, 1006, 1007,
    ]);
    expect(pastSchedule[0].dateKey).toBe('2026-12-27');

    // Completed today skips offset 0 and keeps days 1..6 with streak-alive copy
    const activeMetrics: StreakMetrics = {
      ...baseMetrics,
      currentStreak: 6,
      streakState: 'active',
      lastCompletedDate: '2026-12-26',
    };
    const completedSchedule = buildUpcomingReminderSchedule(
      baseSettings,
      completeToday,
      activeMetrics,
      morningNow,
    );
    expect(completedSchedule).toHaveLength(6);
    expect(completedSchedule.map((item) => item.id)).toEqual([
      1002, 1003, 1004, 1005, 1006, 1007,
    ]);
    expect(completedSchedule[0].dateKey).toBe('2026-12-27');
    expect(completedSchedule[0].title).toContain('6-day');

    // Already notified today skips offset 0 and keeps days 1..6
    const notifiedSchedule = buildUpcomingReminderSchedule(
      { ...baseSettings, lastNotifiedDate: '2026-12-26' },
      incompleteToday,
      baseMetrics,
      morningNow,
    );
    expect(notifiedSchedule).toHaveLength(6);
    expect(notifiedSchedule.map((item) => item.id)).toEqual([
      1002, 1003, 1004, 1005, 1006, 1007,
    ]);

    // No streak and incomplete today uses check-in copy for future days
    const zeroMetrics: StreakMetrics = {
      ...baseMetrics,
      currentStreak: 0,
      streakState: 'broken',
      lastCompletedDate: null,
    };
    const freshSchedule = buildUpcomingReminderSchedule(
      baseSettings,
      incompleteToday,
      zeroMetrics,
      morningNow,
      3,
    );
    expect(freshSchedule).toHaveLength(3);
    expect(freshSchedule[1].title.toLowerCase()).toContain('check-in');
  });
});

describe('native notification scheduling', () => {
  it('omits sound on Android notification objects and verifies pending count', async () => {
    vi.resetModules();

    const createChannel = vi.fn().mockResolvedValue(undefined);
    const cancel = vi.fn().mockResolvedValue(undefined);
    const checkPermissions = vi.fn().mockResolvedValue({ display: 'granted' });
    const schedule = vi.fn().mockResolvedValue({ notifications: [] });
    const getPending = vi.fn().mockResolvedValue({
      notifications: [
        { id: 1001 },
        { id: 1002 },
        { id: 1003 },
        { id: 1004 },
        { id: 1005 },
        { id: 1006 },
        { id: 1007 },
      ],
    });

    vi.doMock('@capacitor/core', () => ({
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
      },
    }));

    vi.doMock('@capacitor/local-notifications', () => ({
      LocalNotifications: {
        createChannel,
        cancel,
        checkPermissions,
        schedule,
        getPending,
      },
    }));

    const {
      syncNativeDailyReminders,
      CHANNEL_SOUND_ID,
      CHANNEL_SILENT_ID,
    } = await import('@/lib/nativeNotifications');

    const incompleteToday = makePartialDay('2026-12-26', 1, 3);
    const metrics: StreakMetrics = {
      currentStreak: 4,
      maxStreak: 4,
      monthlyStreakDays: 4,
      monthlyCompletionRate: 80,
      daysInSelectedMonth: 31,
      streakState: 'pending',
      lastCompletedDate: '2026-12-25',
    };
    const morningNow = new Date(2026, 11, 26, 10, 0, 0);

    const soundResult = await syncNativeDailyReminders(
      {
        enabled: true,
        time: '20:00',
        soundEnabled: true,
        lastNotifiedDate: null,
      },
      incompleteToday,
      metrics,
      morningNow,
    );

    expect(createChannel).toHaveBeenCalledTimes(2);
    expect(schedule).toHaveBeenCalledTimes(1);
    const scheduledPayloads = schedule.mock.calls[0][0].notifications;
    expect(scheduledPayloads).toHaveLength(7);
    for (const item of scheduledPayloads) {
      expect(item.channelId).toBe(CHANNEL_SOUND_ID);
      expect(item.smallIcon).toBe('ic_stat_flame');
      expect(item.iconColor).toBe('#f97316');
      expect(item.schedule.allowWhileIdle).toBe(true);
      expect('sound' in item).toBe(false);
    }
    expect(getPending).toHaveBeenCalledTimes(1);
    expect(soundResult.scheduledCount).toBe(7);
    expect(soundResult.nextFireAt).not.toBeNull();

    // Silent mode uses silent channel and still omits notification-level sound on Android
    schedule.mockClear();
    await syncNativeDailyReminders(
      {
        enabled: true,
        time: '20:00',
        soundEnabled: false,
        lastNotifiedDate: null,
      },
      incompleteToday,
      metrics,
      morningNow,
    );
    const silentPayloads = schedule.mock.calls[0][0].notifications;
    expect(silentPayloads[0].channelId).toBe(CHANNEL_SILENT_ID);
    expect('sound' in silentPayloads[0]).toBe(false);

    vi.doUnmock('@capacitor/core');
    vi.doUnmock('@capacitor/local-notifications');
  });
});
