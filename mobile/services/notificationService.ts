import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'streakup-daily-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Daily Habit Reminders',
    description: 'Notifications to remind you to complete your daily habits and maintain your streak.',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 300, 150, 300],
    lightColor: '#8B5CF6',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: 'default',
    enableVibrate: true,
    enableLights: true,
    bypassDnd: false,
    showBadge: true,
  });
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await setupNotificationChannel();

  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
    android: {},
  });

  return status === 'granted';
}

export async function cancelAllReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Sends a test notification after `seconds` so the user can leave the app or lock the screen
 * and verify notifications pop up properly outside the app.
 */
export async function sendTestNotification(seconds = 3): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  const granted = await ensureNotificationPermission();
  if (!granted) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '⚔️ StreakUp • Habit Reminder',
      body: 'Your hero quest is active! Complete your daily habits and keep your streak alive 🔥',
      sound: 'default',
      vibrate: [0, 300, 150, 300],
      priority: Notifications.AndroidNotificationPriority.MAX,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: Math.max(1, seconds),
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });

  return true;
}

export interface SyncReminderOptions {
  enabled: boolean;
  hour: number;
  minute: number;
  habits?: Array<{ id: string; name: string; completedToday: boolean }>;
  habitName?: string | null;
  completedToday?: boolean;
}

/**
 * Schedules daily local notifications in the device's local timezone.
 * Supports multiple habits and daily recurring notifications.
 */
export async function syncDailyReminder(
  options: SyncReminderOptions
): Promise<boolean> {
  if (Platform.OS === 'web') return false;

  await cancelAllReminders();

  if (!options.enabled) {
    return true;
  }

  const granted = await ensureNotificationPermission();
  if (!granted) {
    return false;
  }

  // Format habit name or multiple habits
  let reminderTitle = 'StreakUp • Daily Habit Reminder';
  let reminderBody = 'Don\'t break the chain! Complete your daily habits to level up your hero 🔥';

  if (options.habits && options.habits.length > 0) {
    const pendingHabits = options.habits.filter((h) => !h.completedToday);
    if (pendingHabits.length === 1) {
      reminderTitle = `StreakUp • ${pendingHabits[0].name}`;
      reminderBody = `Your habit "${pendingHabits[0].name}" is waiting! Complete it to keep your streak alive.`;
    } else if (pendingHabits.length > 1) {
      const names = pendingHabits.map((h) => h.name).slice(0, 2).join(', ');
      const more = pendingHabits.length > 2 ? ` and ${pendingHabits.length - 2} more` : '';
      reminderTitle = `StreakUp • ${pendingHabits.length} Habits Waiting`;
      reminderBody = `Keep your streak alive! Complete ${names}${more} today.`;
    }
  } else if (options.habitName) {
    reminderTitle = `StreakUp • ${options.habitName}`;
    reminderBody = `Your daily habit "${options.habitName}" is waiting! Complete it and level up.`;
  }

  // Schedule a recurring daily notification trigger
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: reminderTitle,
        body: reminderBody,
        sound: 'default',
        vibrate: [0, 300, 150, 300],
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: options.hour,
        minute: options.minute,
        channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
      },
    });
  } catch {
    // Fallback: Schedule the next 7 days using date triggers
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const triggerDate = new Date(now);
      triggerDate.setDate(now.getDate() + i);
      triggerDate.setHours(options.hour, options.minute, 0, 0);

      if (triggerDate.getTime() > now.getTime()) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: reminderTitle,
            body: reminderBody,
            sound: 'default',
            vibrate: [0, 300, 150, 300],
            priority: Notifications.AndroidNotificationPriority.MAX,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: triggerDate,
            channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
          },
        });
      }
    }
  }

  return true;
}
