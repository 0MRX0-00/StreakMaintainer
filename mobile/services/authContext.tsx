import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ApiRequestError, AuthUser, api } from './apiClient';
import { clearAuthToken, getAuthToken, saveAuthToken } from './tokenStorage';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isHydrating: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const storedToken = await getAuthToken();
        if (!storedToken) {
          return;
        }
        const { user: fetchedUser } = await api.getMe(storedToken);
        if (active) {
          setToken(storedToken);
          setUser(fetchedUser);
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

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    await saveAuthToken(res.token);
    setToken(res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      confirmPassword: string
    ) => {
      const res = await api.register({
        fullName,
        email,
        password,
        confirmPassword,
      });
      await saveAuthToken(res.token);
      setToken(res.token);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(async () => {
    await clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isHydrating,
      login,
      register,
      logout,
    }),
    [user, token, isHydrating, login, register, logout]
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
