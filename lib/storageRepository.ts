import type { PersistedStreakState } from '@/types/streak';

export const STORAGE_KEY = 'streak_maintainer_v1';

export interface StreakRepository {
  load(): PersistedStreakState | null;
  save(state: PersistedStreakState): void;
  clear(): void;
}

function isValidPersistedState(value: unknown): value is PersistedStreakState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<PersistedStreakState>;
  if (candidate.version !== 1) return false;
  if (!candidate.logs || typeof candidate.logs !== 'object' || Array.isArray(candidate.logs)) {
    return false;
  }
  if (!Array.isArray(candidate.recurringTemplates)) return false;
  if (
    !candidate.reminderSettings ||
    typeof candidate.reminderSettings !== 'object' ||
    Array.isArray(candidate.reminderSettings)
  ) {
    return false;
  }
  return true;
}

export const localStorageRepository: StreakRepository = {
  load(): PersistedStreakState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      return isValidPersistedState(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },

  save(state: PersistedStreakState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or privacy mode errors gracefully.
    }
  },

  clear(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully.
    }
  },
};
