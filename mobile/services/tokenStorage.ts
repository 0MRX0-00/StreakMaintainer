import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'streakup_auth_token';
const REMINDER_KEY = 'streakup_reminder_prefs';
const AVATAR_KEY = 'streakup_selected_avatar';

export type AvatarGender = 'male' | 'female';

export interface StoredReminderPrefs {
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
  });
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
    return null;
  }
  return SecureStore.getItemAsync(key);
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export async function saveAuthToken(token: string): Promise<void> {
  await setItem(TOKEN_KEY, token);
}

export async function getAuthToken(): Promise<string | null> {
  return getItem(TOKEN_KEY);
}

export async function clearAuthToken(): Promise<void> {
  await deleteItem(TOKEN_KEY);
}

export async function saveReminderPrefsLocal(
  prefs: StoredReminderPrefs
): Promise<void> {
  await setItem(REMINDER_KEY, JSON.stringify(prefs));
}

export async function getReminderPrefsLocal(): Promise<StoredReminderPrefs | null> {
  const raw = await getItem(REMINDER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredReminderPrefs;
  } catch {
    return null;
  }
}

export async function clearReminderPrefsLocal(): Promise<void> {
  await deleteItem(REMINDER_KEY);
}

export async function saveSelectedAvatar(avatar: AvatarGender): Promise<void> {
  await setItem(AVATAR_KEY, avatar);
}

export async function getSelectedAvatar(): Promise<AvatarGender> {
  const val = await getItem(AVATAR_KEY);
  return val === 'female' ? 'female' : 'male';
}

