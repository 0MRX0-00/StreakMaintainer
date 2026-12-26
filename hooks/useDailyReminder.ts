'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import type { PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type {
  DailyLog,
  ExactAlarmStatus,
  ReminderBanner,
  ReminderPermissionStatus,
  ReminderRuntimeInfo,
  ReminderSettings,
  StreakMetrics,
} from '@/types/streak';
import {
  addDaysToDateKey,
  buildUpcomingReminderSchedule,
  formatDisplayDate,
  formatTime12h,
  getLocalDateKey,
  getReminderMessage,
  shouldTriggerReminder,
} from '@/lib/streakEngine';
import {
  TEST_NOTIFICATION_ID,
  checkExactAlarmPermission,
  checkNativeNotificationPermission,
  getRuntimePlatform,
  isNativeNotificationsRuntime,
  openExactAlarmSettings as openNativeExactAlarmSettings,
  requestNativeNotificationPermission,
  sendNativeTestNotification,
  syncNativeDailyReminders,
} from '@/lib/nativeNotifications';

export interface UseDailyReminderParams {
  settings: ReminderSettings;
  todayLog: DailyLog;
  metrics: StreakMetrics;
  todayKey: string;
  onMarkNotified: () => void;
  isPaused?: boolean;
}

async function playGentleChime(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;

    const playNote = (frequency: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.08, now + startOffset + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playNote(523.25, 0, 0.35); // C5
    playNote(659.25, 0.14, 0.45); // E5

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Web Audio may be blocked prior to user gesture or unsupported.
  }
}

function fireWebNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      tag: 'streakforge-daily-reminder',
    });
    return true;
  } catch {
    // Notification constructor may throw in restricted contexts.
    return false;
  }
}

function formatNextScheduledLabel(
  nextFireAt: Date | null,
  settings: ReminderSettings,
  todayLog: DailyLog,
  todayKey: string,
): string | null {
  if (!settings.enabled || !nextFireAt) return null;
  const timeLabel = formatTime12h(settings.time);
  const fireDateKey = getLocalDateKey(nextFireAt);

  if (fireDateKey === todayKey) {
    return `Today at ${timeLabel}`;
  }
  if (fireDateKey === addDaysToDateKey(todayKey, 1)) {
    return todayLog.isStreakDay
      ? `Tomorrow at ${timeLabel} (today complete)`
      : `Tomorrow at ${timeLabel}`;
  }
  return `${formatDisplayDate(fireDateKey)} at ${timeLabel}`;
}

export function useDailyReminder({
  settings,
  todayLog,
  metrics,
  todayKey,
  onMarkNotified,
  isPaused = false,
}: UseDailyReminderParams) {
  const [platform, setPlatform] = useState<'android' | 'ios' | 'web'>('web');
  const [isNative, setIsNative] = useState(false);
  const [isNotificationSupported, setIsNotificationSupported] = useState(false);
  const [permissionStatus, setPermissionStatus] =
    useState<ReminderPermissionStatus>('default');
  const [exactAlarmStatus, setExactAlarmStatus] =
    useState<ExactAlarmStatus>('not-applicable');
  const [scheduledCount, setScheduledCount] = useState(0);
  const [syncedNextFireAt, setSyncedNextFireAt] = useState<Date | null>(null);
  const [resumeNonce, setResumeNonce] = useState(0);
  const [activeBanner, setActiveBanner] = useState<ReminderBanner | null>(null);

  const latestRef = useRef({
    settings,
    todayLog,
    metrics,
    todayKey,
    onMarkNotified,
    isPaused,
    isNative,
    permissionStatus,
  });
  latestRef.current = {
    settings,
    todayLog,
    metrics,
    todayKey,
    onMarkNotified,
    isPaused,
    isNative,
    permissionStatus,
  };

  const inFlightDateRef = useRef<string | null>(null);
  const prevTodayKeyRef = useRef<string>(todayKey);
  const syncSeqRef = useRef(0);

  const refreshRuntimeStatus = useCallback(async () => {
    const native = isNativeNotificationsRuntime();
    const detectedPlatform = getRuntimePlatform();
    setIsNative(native);
    setPlatform(detectedPlatform);

    if (native) {
      setIsNotificationSupported(true);
      const [perm, exact] = await Promise.all([
        checkNativeNotificationPermission(),
        detectedPlatform === 'android'
          ? checkExactAlarmPermission()
          : Promise.resolve<ExactAlarmStatus>('not-applicable'),
      ]);
      setPermissionStatus(perm);
      setExactAlarmStatus(exact);
      return;
    }

    setExactAlarmStatus('not-applicable');
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setIsNotificationSupported(false);
      setPermissionStatus('unsupported');
      return;
    }
    setIsNotificationSupported(true);
    setPermissionStatus(Notification.permission);
  }, []);

  // Initial detection + resume listeners (visibilitychange, focus, native appStateChange).
  useEffect(() => {
    void refreshRuntimeStatus();

    const handleResume = () => {
      void refreshRuntimeStatus();
      setResumeNonce((prev) => prev + 1);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleResume();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleResume);

    let disposed = false;
    let appStateHandle: PluginListenerHandle | null = null;

    if (isNativeNotificationsRuntime()) {
      App.addListener('appStateChange', ({ isActive }) => {
        if (isActive && !disposed) {
          handleResume();
        }
      })
        .then((handle) => {
          if (disposed) {
            void handle.remove();
          } else {
            appStateHandle = handle;
          }
        })
        .catch(() => {});
    }

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleResume);
      if (appStateHandle) {
        void appStateHandle.remove();
      }
    };
  }, [refreshRuntimeStatus]);

  // Listen to native received notifications to display the in-app banner cleanly.
  useEffect(() => {
    if (!isNative) return;

    let disposed = false;
    let receivedHandle: PluginListenerHandle | null = null;

    LocalNotifications.addListener('localNotificationReceived', (notification) => {
      if (disposed) return;

      const extra =
        notification.extra && typeof notification.extra === 'object'
          ? (notification.extra as { dateKey?: unknown; type?: unknown })
          : undefined;
      const isTest =
        notification.id === TEST_NOTIFICATION_ID ||
        extra?.type === 'test-reminder';

      const current = latestRef.current;
      const fallback = getReminderMessage(current.metrics, current.todayLog);
      const title = notification.title || fallback.title;
      const body = notification.body || fallback.body;

      setActiveBanner({ title, body, isTest });

      if (isTest) return;

      const notificationDateKey =
        typeof extra?.dateKey === 'string' ? extra.dateKey : current.todayKey;
      if (
        notificationDateKey === current.todayKey &&
        current.settings.lastNotifiedDate !== current.todayKey &&
        inFlightDateRef.current !== current.todayKey
      ) {
        inFlightDateRef.current = current.todayKey;
        current.onMarkNotified();
      }
    })
      .then((handle) => {
        if (disposed) {
          void handle.remove();
        } else {
          receivedHandle = handle;
        }
      })
      .catch(() => {});

    return () => {
      disposed = true;
      if (receivedHandle) {
        void receivedHandle.remove();
      }
    };
  }, [isNative]);

  // Reset in-flight guard when day changes, lastNotifiedDate clears, or state reflects it.
  useEffect(() => {
    if (
      inFlightDateRef.current !== null &&
      (inFlightDateRef.current !== todayKey ||
        settings.lastNotifiedDate === null ||
        settings.lastNotifiedDate === todayKey)
    ) {
      inFlightDateRef.current = null;
    }
  }, [todayKey, settings.lastNotifiedDate]);

  // Clear stale non-test reminder banners when today hits 100%, reminders are disabled,
  // or the local calendar day rolls over. Test preview banners remain until dismissed.
  useEffect(() => {
    const dayChanged = prevTodayKeyRef.current !== todayKey;
    prevTodayKeyRef.current = todayKey;

    if (todayLog.isStreakDay || !settings.enabled || dayChanged) {
      setActiveBanner((prev) => (prev && !prev.isTest ? null : prev));
    }
  }, [todayLog.isStreakDay, settings.enabled, todayKey]);

  // Sync rolling 7-day native schedule whenever relevant state or resume changes.
  useEffect(() => {
    if (!isNative) {
      setScheduledCount(0);
      setSyncedNextFireAt(null);
      return;
    }

    if (isPaused) return;

    const seq = ++syncSeqRef.current;

    void syncNativeDailyReminders(
      settings,
      todayLog,
      metrics,
      new Date(),
    ).then((result) => {
      if (seq !== syncSeqRef.current) return;
      setScheduledCount(result.scheduledCount);
      setSyncedNextFireAt(result.nextFireAt);
    });
  }, [
    isNative,
    isPaused,
    settings,
    settings.enabled,
    settings.time,
    settings.soundEnabled,
    settings.lastNotifiedDate,
    todayLog,
    todayLog.isStreakDay,
    todayLog.completedCount,
    todayLog.totalCount,
    metrics,
    metrics.currentStreak,
    todayKey,
    permissionStatus,
    resumeNonce,
  ]);

  const checkAndTriggerForeground = useCallback(() => {
    const current = latestRef.current;
    if (current.isPaused) return;
    // On native with granted permission, OS AlarmManager is the source of truth
    // and `localNotificationReceived` handles the banner without double-firing.
    if (current.isNative && current.permissionStatus === 'granted') return;
    if (inFlightDateRef.current === current.todayKey) return;
    if (!shouldTriggerReminder(current.settings, current.todayLog, new Date())) {
      return;
    }

    inFlightDateRef.current = current.todayKey;
    const { title, body } = getReminderMessage(current.metrics, current.todayLog);

    if (!current.isNative) {
      fireWebNotification(title, body);
    }
    setActiveBanner({ title, body, isTest: false });
    if (current.settings.soundEnabled) {
      void playGentleChime();
    }
    current.onMarkNotified();
  }, []);

  // Foreground polling for Web (and native fallback only when OS permission is not granted).
  useEffect(() => {
    if (!settings.enabled || isPaused) return;
    if (isNative && permissionStatus === 'granted') return;

    checkAndTriggerForeground();
    const intervalId = window.setInterval(checkAndTriggerForeground, 15_000);
    return () => window.clearInterval(intervalId);
  }, [
    settings.enabled,
    settings.time,
    settings.lastNotifiedDate,
    todayLog.isStreakDay,
    todayKey,
    isPaused,
    isNative,
    permissionStatus,
    checkAndTriggerForeground,
  ]);

  const requestPermission =
    useCallback(async (): Promise<ReminderPermissionStatus> => {
      if (isNativeNotificationsRuntime()) {
        setIsNative(true);
        setIsNotificationSupported(true);
        const result = await requestNativeNotificationPermission();
        setPermissionStatus(result);
        if (getRuntimePlatform() === 'android') {
          const exact = await checkExactAlarmPermission();
          setExactAlarmStatus(exact);
        }
        setResumeNonce((prev) => prev + 1);
        return result;
      }

      if (typeof window === 'undefined' || !('Notification' in window)) {
        setIsNotificationSupported(false);
        setPermissionStatus('unsupported');
        return 'unsupported';
      }
      try {
        const result = await Notification.requestPermission();
        setPermissionStatus(result);
        return result;
      } catch {
        const current = Notification.permission;
        setPermissionStatus(current);
        return current;
      }
    }, []);

  const openExactAlarmSettings = useCallback(async (): Promise<void> => {
    const nextStatus = await openNativeExactAlarmSettings();
    setExactAlarmStatus(nextStatus);
    setResumeNonce((prev) => prev + 1);
  }, []);

  const dismissBanner = useCallback(() => {
    setActiveBanner(null);
  }, []);

  const triggerTestReminder = useCallback(async (): Promise<void> => {
    const current = latestRef.current;
    const { title, body } = getReminderMessage(current.metrics, current.todayLog);

    if (isNativeNotificationsRuntime()) {
      let effectivePermission = current.permissionStatus;
      if (effectivePermission === 'default') {
        effectivePermission = await requestPermission();
      }

      const sent =
        effectivePermission === 'granted'
          ? await sendNativeTestNotification(
              title,
              body,
              current.settings.soundEnabled,
            )
          : false;

      setActiveBanner({ title, body, isTest: true });
      // Avoid double audio when the native notification channel plays the chime.
      if (!sent && current.settings.soundEnabled) {
        void playGentleChime();
      }
      return;
    }

    fireWebNotification(title, body);
    setActiveBanner({ title, body, isTest: true });
    if (current.settings.soundEnabled) {
      void playGentleChime();
    }
  }, [requestPermission]);

  const previewNextFireAt = useMemo(() => {
    if (!settings.enabled) return null;
    if (isNative && syncedNextFireAt) return syncedNextFireAt;
    const entries = buildUpcomingReminderSchedule(
      settings,
      todayLog,
      metrics,
      new Date(),
      7,
    );
    return entries[0]?.fireAt ?? null;
  }, [
    isNative,
    syncedNextFireAt,
    settings,
    todayLog,
    metrics,
    // Recompute when day rolls over or resume triggers.
    todayKey,
    resumeNonce,
  ]);

  const runtimeInfo: ReminderRuntimeInfo = useMemo(
    () => ({
      platform,
      isNative,
      exactAlarmStatus,
      nextScheduledLabel: formatNextScheduledLabel(
        previewNextFireAt,
        settings,
        todayLog,
        todayKey,
      ),
      scheduledCount: isNative ? scheduledCount : 0,
    }),
    [
      platform,
      isNative,
      exactAlarmStatus,
      previewNextFireAt,
      settings,
      todayLog,
      todayKey,
      scheduledCount,
    ],
  );

  return {
    permissionStatus,
    isNotificationSupported,
    runtimeInfo,
    requestPermission,
    openExactAlarmSettings,
    activeBanner,
    dismissBanner,
    triggerTestReminder,
  };
}

export type UseDailyReminderReturn = ReturnType<typeof useDailyReminder>;
