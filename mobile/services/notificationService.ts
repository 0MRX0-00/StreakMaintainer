import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'streakup-daily-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Daily Habit Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 100, 200],
      lightColor: '#8B5CF6',
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Schedules daily local notifications in the device's local timezone.
 * Skips today if the habit is already completed today so we never nag after completion.
 */
export async function syncDailyReminder(options: {
  enabled: boolean;
  hour: number;
  minute: number;
  habitName: string | null;
  completedToday: boolean;
}): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await cancelAllReminders();

  if (!options.enabled || !options.habitName) {
    return true;
  }

  const granted = await ensureNotificationPermission();
  if (!granted) {
    return false;
  }

  const now = new Date();
  const startDayOffset = (() => {
    if (options.completedToday) return 1;
    const todayTarget = new Date(now);
    todayTarget.setHours(options.hour, options.minute, 0, 0);
    return todayTarget.getTime() > now.getTime() ? 0 : 1;
  })();

  // Schedule the next 7 days in local time so completed days are skipped cleanly
  for (let i = 0; i < 7; i++) {
    const triggerDate = new Date(now);
    triggerDate.setDate(now.getDate() + startDayOffset + i);
    triggerDate.setHours(options.hour, options.minute, 0, 0);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: `StreakUp • ${options.habitName}`,
        body: `Your daily habit "${options.habitName}" is waiting! Complete it and keep your streak alive.`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });
  }

  return true;
}
