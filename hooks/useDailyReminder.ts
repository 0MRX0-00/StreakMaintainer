'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  DailyLog,
  ReminderBanner,
  ReminderPermissionStatus,
  ReminderSettings,
  StreakMetrics,
} from '@/types/streak';
import { getReminderMessage, shouldTriggerReminder } from '@/lib/streakEngine';

export interface UseDailyReminderParams {
  settings: ReminderSettings;
  todayLog: DailyLog;
  metrics: StreakMetrics;
  todayKey: string;
  onMarkNotified: () => void;
  isPaused?: boolean;
}

function playGentleChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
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
    }, 800);
  } catch {
    // Web Audio may be blocked prior to user gesture or unsupported.
  }
}

function fireWebNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    new Notification(title, {
      body,
      tag: 'streakforge-daily-reminder',
    });
  } catch {
    // Notification constructor may throw in restricted contexts.
  }
}

export function useDailyReminder({
  settings,
  todayLog,
  metrics,
  todayKey,
  onMarkNotified,
  isPaused = false,
}: UseDailyReminderParams) {
  const [isNotificationSupported, setIsNotificationSupported] = useState(false);
  const [permissionStatus, setPermissionStatus] =
    useState<ReminderPermissionStatus>('default');
  const [activeBanner, setActiveBanner] = useState<ReminderBanner | null>(null);

  const latestRef = useRef({
    settings,
    todayLog,
    metrics,
    todayKey,
    onMarkNotified,
    isPaused,
  });
  latestRef.current = {
    settings,
    todayLog,
    metrics,
    todayKey,
    onMarkNotified,
    isPaused,
  };

  const inFlightDateRef = useRef<string | null>(null);
  const prevTodayKeyRef = useRef<string>(todayKey);

  // Read browser notification support & current permission without requesting it.
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setIsNotificationSupported(false);
      setPermissionStatus('unsupported');
      return;
    }
    setIsNotificationSupported(true);
    setPermissionStatus(Notification.permission);
  }, []);

  // Reset in-flight guard when day changes, lastNotifiedDate clears (e.g. reschedule/reset),
  // or state reflects lastNotifiedDate.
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

  const checkAndTrigger = useCallback(() => {
    const current = latestRef.current;
    if (current.isPaused) return;
    if (inFlightDateRef.current === current.todayKey) return;
    if (!shouldTriggerReminder(current.settings, current.todayLog, new Date())) {
      return;
    }

    inFlightDateRef.current = current.todayKey;
    const { title, body } = getReminderMessage(current.metrics, current.todayLog);

    fireWebNotification(title, body);
    setActiveBanner({ title, body, isTest: false });
    if (current.settings.soundEnabled) {
      playGentleChime();
    }
    current.onMarkNotified();
  }, []);

  useEffect(() => {
    if (!settings.enabled || isPaused) return;

    checkAndTrigger();
    const intervalId = window.setInterval(checkAndTrigger, 15_000);
    return () => window.clearInterval(intervalId);
  }, [
    settings.enabled,
    settings.time,
    settings.lastNotifiedDate,
    todayLog.isStreakDay,
    todayKey,
    isPaused,
    checkAndTrigger,
  ]);

  const requestPermission =
    useCallback(async (): Promise<ReminderPermissionStatus> => {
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

  const dismissBanner = useCallback(() => {
    setActiveBanner(null);
  }, []);

  const triggerTestReminder = useCallback(() => {
    const current = latestRef.current;
    const { title, body } = getReminderMessage(current.metrics, current.todayLog);
    fireWebNotification(title, body);
    setActiveBanner({ title, body, isTest: true });
    if (current.settings.soundEnabled) {
      playGentleChime();
    }
  }, []);

  return {
    permissionStatus,
    isNotificationSupported,
    requestPermission,
    activeBanner,
    dismissBanner,
    triggerTestReminder,
  };
}

export type UseDailyReminderReturn = ReturnType<typeof useDailyReminder>;
