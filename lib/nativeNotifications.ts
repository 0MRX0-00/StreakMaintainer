import { Capacitor, type PermissionState } from '@capacitor/core';
import {
  LocalNotifications,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type {
  DailyLog,
  ExactAlarmStatus,
  ReminderPermissionStatus,
  ReminderSettings,
  StreakMetrics,
} from '@/types/streak';
import { buildUpcomingReminderSchedule } from '@/lib/streakEngine';

export const CHANNEL_SOUND_ID = 'streakforge_reminder_sound';
export const CHANNEL_SILENT_ID = 'streakforge_reminder_silent';
export const DAILY_REMINDER_IDS = [
  1001, 1002, 1003, 1004, 1005, 1006, 1007,
] as const;
export const TEST_NOTIFICATION_ID = 9999;

/**
 * Sound filename matching `res/raw/streak_chime.wav`.
 * Android's `NotificationChannelManager.java` strips the file extension at
 * `lastIndexOf('.')` and resolves `android.resource://<pkg>/raw/streak_chime`.
 */
export const REMINDER_SOUND_FILE = 'streak_chime.wav';
/**
 * Silent PCM WAV matching `res/raw/silent_tone.wav`.
 * `NotificationChannelManager.java` skips `setSound(...)` when `sound` is null
 * or empty, which on Android 26+ leaves the default system notification sound
 * active. Pointing the silent channel at a silent WAV guarantees true silence
 * while keeping `importance: 4` (heads-up banner, vibration, lights).
 */
export const SILENT_SOUND_FILE = 'silent_tone.wav';

export function getRuntimePlatform(): 'android' | 'ios' | 'web' {
  try {
    if (!Capacitor.isNativePlatform()) return 'web';
    const platform = Capacitor.getPlatform();
    if (platform === 'android') return 'android';
    if (platform === 'ios') return 'ios';
    return 'web';
  } catch {
    return 'web';
  }
}

export function isNativeNotificationsRuntime(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function mapCapacitorPermission(
  state?: PermissionState,
): ReminderPermissionStatus {
  if (state === 'granted') return 'granted';
  if (state === 'denied') return 'denied';
  if (state === 'prompt' || state === 'prompt-with-rationale') return 'default';
  return 'unsupported';
}

export async function ensureAndroidChannels(): Promise<void> {
  if (getRuntimePlatform() !== 'android') return;

  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_SOUND_ID,
      name: 'Daily Streak Reminders',
      description: 'Reminders with chime sound when tasks are still incomplete',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#f97316',
      sound: REMINDER_SOUND_FILE,
    });
  } catch {
    // Non-fatal: channel creation may fail if plugin unavailable.
  }

  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_SILENT_ID,
      name: 'Daily Streak Reminders (Silent)',
      description: 'Daily reminder notifications with no sound',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#f97316',
      sound: SILENT_SOUND_FILE,
    });
  } catch {
    // Non-fatal: channel creation may fail if plugin unavailable.
  }
}

export async function checkNativeNotificationPermission(): Promise<ReminderPermissionStatus> {
  if (!isNativeNotificationsRuntime()) return 'unsupported';
  try {
    const result = await LocalNotifications.checkPermissions();
    return mapCapacitorPermission(result.display);
  } catch {
    return 'unsupported';
  }
}

export async function requestNativeNotificationPermission(): Promise<ReminderPermissionStatus> {
  if (!isNativeNotificationsRuntime()) return 'unsupported';
  try {
    const result = await LocalNotifications.requestPermissions();
    return mapCapacitorPermission(result.display);
  } catch {
    return checkNativeNotificationPermission();
  }
}

export async function checkExactAlarmPermission(): Promise<ExactAlarmStatus> {
  if (getRuntimePlatform() !== 'android') return 'not-applicable';
  try {
    const result = await LocalNotifications.checkExactNotificationSetting();
    return result.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export async function openExactAlarmSettings(): Promise<ExactAlarmStatus> {
  if (getRuntimePlatform() !== 'android') return 'not-applicable';
  try {
    const result = await LocalNotifications.changeExactNotificationSetting();
    return result.exact_alarm === 'granted' ? 'granted' : 'denied';
  } catch {
    return checkExactAlarmPermission();
  }
}

export interface SyncNativeRemindersResult {
  scheduledCount: number;
  nextFireAt: Date | null;
}

export async function syncNativeDailyReminders(
  settings: ReminderSettings,
  todayLog: DailyLog,
  metrics: StreakMetrics,
  nowDate: Date = new Date(),
): Promise<SyncNativeRemindersResult> {
  if (!isNativeNotificationsRuntime()) {
    return { scheduledCount: 0, nextFireAt: null };
  }

  try {
    await ensureAndroidChannels();

    try {
      await LocalNotifications.cancel({
        notifications: DAILY_REMINDER_IDS.map((id) => ({ id })),
      });
    } catch {
      // Nothing to cancel or plugin error; proceed safely.
    }

    if (!settings.enabled) {
      return { scheduledCount: 0, nextFireAt: null };
    }

    const permission = await checkNativeNotificationPermission();
    if (permission !== 'granted') {
      return { scheduledCount: 0, nextFireAt: null };
    }

    const entries = buildUpcomingReminderSchedule(
      settings,
      todayLog,
      metrics,
      nowDate,
      DAILY_REMINDER_IDS.length,
    );

    if (entries.length === 0) {
      return { scheduledCount: 0, nextFireAt: null };
    }

    const platform = getRuntimePlatform();
    const channelId = settings.soundEnabled
      ? CHANNEL_SOUND_ID
      : CHANNEL_SILENT_ID;
    const soundFile =
      platform === 'android'
        ? settings.soundEnabled
          ? REMINDER_SOUND_FILE
          : SILENT_SOUND_FILE
        : settings.soundEnabled
          ? REMINDER_SOUND_FILE
          : undefined;

    const notifications: LocalNotificationSchema[] = entries.map((item) => ({
      id: item.id,
      title: item.title,
      body: item.body,
      schedule: { at: item.fireAt, allowWhileIdle: true },
      channelId,
      smallIcon: 'ic_stat_flame',
      iconColor: '#f97316',
      autoCancel: true,
      extra: {
        dateKey: item.dateKey,
        type: 'daily-reminder',
      },
      ...(soundFile ? { sound: soundFile } : {}),
    }));

    await LocalNotifications.schedule({ notifications });

    return {
      scheduledCount: entries.length,
      nextFireAt: entries[0]?.fireAt ?? null,
    };
  } catch {
    return { scheduledCount: 0, nextFireAt: null };
  }
}

export async function sendNativeTestNotification(
  title: string,
  body: string,
  soundEnabled: boolean,
): Promise<boolean> {
  if (!isNativeNotificationsRuntime()) return false;

  try {
    await ensureAndroidChannels();

    try {
      await LocalNotifications.cancel({
        notifications: [{ id: TEST_NOTIFICATION_ID }],
      });
    } catch {
      // Ignore cancel errors for missing notification.
    }

    const platform = getRuntimePlatform();
    const soundFile =
      platform === 'android'
        ? soundEnabled
          ? REMINDER_SOUND_FILE
          : SILENT_SOUND_FILE
        : soundEnabled
          ? REMINDER_SOUND_FILE
          : undefined;

    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_NOTIFICATION_ID,
          title,
          body,
          schedule: {
            at: new Date(Date.now() + 1500),
            allowWhileIdle: true,
          },
          channelId: soundEnabled ? CHANNEL_SOUND_ID : CHANNEL_SILENT_ID,
          smallIcon: 'ic_stat_flame',
          iconColor: '#f97316',
          autoCancel: true,
          extra: {
            type: 'test-reminder',
          },
          ...(soundFile ? { sound: soundFile } : {}),
        },
      ],
    });

    return true;
  } catch {
    return false;
  }
}
