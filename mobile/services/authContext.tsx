import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ApiRequestError, AuthUser, ReminderPreferences, api } from './apiClient';
import { cancelAllReminders } from './notificationService';
import {
  AvatarGender,
  clearAuthToken,
  clearReminderPrefsLocal,
  getAuthToken,
  getSelectedAvatar,
  saveAuthToken,
  saveReminderPrefsLocal,
  saveSelectedAvatar,
} from './tokenStorage';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  selectedAvatar: AvatarGender;
  setAvatar: (avatar: AvatarGender) => Promise<void>;
  isHydrating: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string,
    avatar?: AvatarGender
  ) => Promise<void>;
  updateReminder: (prefs: ReminderPreferences) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatarState] = useState<AvatarGender>('male');
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const [storedToken, storedAvatar] = await Promise.all([
          getAuthToken(),
          getSelectedAvatar(),
        ]);
        if (active) {
          setSelectedAvatarState(storedAvatar);
        }
        if (!storedToken) {
          return;
        }
        const { user: fetchedUser } = await api.getMe(storedToken);
        if (active) {
          setToken(storedToken);
          setUser(fetchedUser);
          await saveReminderPrefsLocal({
            reminderEnabled: fetchedUser.reminderEnabled,
            reminderHour: fetchedUser.reminderHour,
            reminderMinute: fetchedUser.reminderMinute,
          });
        }
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 401) {
          await clearAuthToken();
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const setAvatar = useCallback(async (avatar: AvatarGender) => {
    await saveSelectedAvatar(avatar);
    setSelectedAvatarState(avatar);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    await saveAuthToken(res.token);
    await saveReminderPrefsLocal({
      reminderEnabled: res.user.reminderEnabled,
      reminderHour: res.user.reminderHour,
      reminderMinute: res.user.reminderMinute,
    });
    setToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      confirmPassword: string,
      avatar: AvatarGender = 'male'
    ) => {
      const res = await api.register({
        fullName,
        email,
        password,
        confirmPassword,
      });
      await Promise.all([
        saveAuthToken(res.token),
        saveSelectedAvatar(avatar),
        saveReminderPrefsLocal({
          reminderEnabled: res.user.reminderEnabled,
          reminderHour: res.user.reminderHour,
          reminderMinute: res.user.reminderMinute,
        }),
      ]);
      setSelectedAvatarState(avatar);
      setToken(res.token);
      setUser(res.user);
    },
    []
  );

  const updateReminder = useCallback(
    async (prefs: ReminderPreferences) => {
      if (!token) return;
      const res = await api.updatePreferences(token, prefs);
      await saveReminderPrefsLocal(res.preferences);
      setUser((prev) => (prev ? { ...prev, ...res.preferences } : prev));
    },
    [token]
  );

  const logout = useCallback(async () => {
    await Promise.all([
      clearAuthToken(),
      clearReminderPrefsLocal(),
      cancelAllReminders(),
    ]);
    setToken(null);
    setUser(null);
  }, []);

  const deleteAccount = useCallback(
    async (password: string) => {
      if (!token) return;
      await api.deleteAccount(token, password);
      await logout();
    },
    [token, logout]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      selectedAvatar,
      setAvatar,
      isHydrating,
      login,
      register,
      updateReminder,
      deleteAccount,
      logout,
    }),
    [
      user,
      token,
      selectedAvatar,
      setAvatar,
      isHydrating,
      login,
      register,
      updateReminder,
      deleteAccount,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
