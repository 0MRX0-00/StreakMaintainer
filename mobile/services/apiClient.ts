import { getApiBaseUrl, getDeviceTimezone } from './config';

export type CharacterStage = 'Beginner' | 'Apprentice' | 'Warrior';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  createdAt: string;
}

export interface ReminderPreferences {
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface HabitDTO {
  id: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  completedToday: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StreakStatus = 'completed' | 'at_risk' | 'inactive';

export interface DailyActivityItem {
  date: string;
  completedCount: number;
  totalCount: number;
  allCompleted: boolean;
}

export interface ProgressDTO {
  habits: HabitDTO[];
  habitName: string | null;
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  currentLevel: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  characterStage: CharacterStage;
  completedToday: boolean;
  allCompletedToday: boolean;
  completedHabitsToday: number;
  totalHabitsToday: number;
  streakStatus: StreakStatus;
  lastCompletedDate: string | null;
  lastCompletedDayKey: string | null;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface CompleteProgressResponse {
  progress: ProgressDTO;
  completedHabitId: string;
  xpAwarded: number;
  leveledUp: boolean;
  previousLevel: number;
  streakIncremented: boolean;
}

export interface UncompleteProgressResponse {
  progress: ProgressDTO;
  uncompletedHabitId: string;
  xpDeducted: number;
}

export interface CompletionHistoryDTO {
  month: string;
  todayKey: string;
  currentStreak: number;
  longestStreak: number;
  habitCreatedDate: string | null;
  completedDates: string[];
  dailyActivity: DailyActivityItem[];
  totalActiveHabits: number;
  streakDaysInMonth: number;
}

export class ApiRequestError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    token?: string | null;
    body?: Record<string, unknown>;
  } = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    throw new ApiRequestError(
      0,
      isTimeout
        ? `Request timed out connecting to ${baseUrl}. Make sure the backend is running and reachable.`
        : `Unable to reach the StreakUp server (${baseUrl}). Check your network connection.`
    );
  } finally {
    clearTimeout(timeoutId);
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    // Response had no JSON body
  }

  if (!response.ok) {
    const message =
      typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}`;
    throw new ApiRequestError(response.status, message);
  }

  return data as unknown as T;
}

export const api = {
  register(payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) {
    return apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  login(payload: { email: string; password: string }) {
    return apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  getMe(token: string) {
    return apiRequest<{ user: AuthUser }>('/api/auth/me', {
      method: 'GET',
      token,
    });
  },

  updatePreferences(token: string, prefs: ReminderPreferences) {
    return apiRequest<{ preferences: ReminderPreferences }>('/api/auth/preferences', {
      method: 'PUT',
      token,
      body: prefs as unknown as Record<string, unknown>,
    });
  },

  forgotPassword(email: string) {
    return apiRequest<{ message: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  },

  resetPassword(payload: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }) {
    return apiRequest<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: payload,
    });
  },

  deleteAccount(token: string, password: string) {
    return apiRequest<{ message: string }>('/api/auth/account', {
      method: 'DELETE',
      token,
      body: { password },
    });
  },

  getHabit(token: string) {
    return apiRequest<{ habits: HabitDTO[]; habit: HabitDTO | null }>('/api/habit', {
      method: 'GET',
      token,
    });
  },

  createHabit(token: string, name: string) {
    return apiRequest<{ habit: HabitDTO }>('/api/habit', {
      method: 'POST',
      token,
      body: { name, timezone: getDeviceTimezone() },
    });
  },

  updateHabit(token: string, id: string, name: string) {
    return apiRequest<{ habit: HabitDTO }>(`/api/habit/${id}`, {
      method: 'PUT',
      token,
      body: { name, timezone: getDeviceTimezone() },
    });
  },

  deleteHabit(token: string, id: string) {
    const tz = encodeURIComponent(getDeviceTimezone());
    return apiRequest<{ message: string }>(`/api/habit/${id}?timezone=${tz}`, {
      method: 'DELETE',
      token,
    });
  },

  getProgress(token: string) {
    const tz = encodeURIComponent(getDeviceTimezone());
    return apiRequest<{ progress: ProgressDTO }>(`/api/progress?timezone=${tz}`, {
      method: 'GET',
      token,
    });
  },

  completeHabit(token: string, habitId?: string) {
    return apiRequest<CompleteProgressResponse>('/api/progress/complete', {
      method: 'POST',
      token,
      body: { ...(habitId ? { habitId } : {}), timezone: getDeviceTimezone() },
    });
  },

  uncompleteHabit(token: string, habitId: string) {
    return apiRequest<UncompleteProgressResponse>('/api/progress/uncomplete', {
      method: 'POST',
      token,
      body: { habitId, timezone: getDeviceTimezone() },
    });
  },

  getHistory(token: string, month?: string) {
    const tz = encodeURIComponent(getDeviceTimezone());
    const monthParam = month && month.trim() ? `month=${encodeURIComponent(month.trim())}&` : '';
    return apiRequest<{ history: CompletionHistoryDTO }>(
      `/api/progress/history?${monthParam}timezone=${tz}`,
      {
        method: 'GET',
        token,
      }
    );
  },
};
