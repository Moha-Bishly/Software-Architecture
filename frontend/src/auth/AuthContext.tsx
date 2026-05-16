import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '@/api/auth';
import { clearToken, setToken } from '@/api/client';
import type { AuthResponse, Role } from '@/types';

interface AuthState {
  user: AuthResponse | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthResponse>;
  register: (name: string, email: string, password: string) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

const STORAGE_KEY = 'taskflow.user';

function loadUser(): AuthResponse | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthResponse) : null;
  } catch {
    return null;
  }
}

function persistUser(u: AuthResponse | null) {
  if (u) localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
  else localStorage.removeItem(STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthResponse | null>(() => loadUser());
  const [loading, setLoading] = useState(false);

  const apply = useCallback((u: AuthResponse) => {
    setToken(u.token);
    setUser(u);
    persistUser(u);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      try {
        const result = await authApi.login(email, password);
        apply(result);
        return result;
      } finally {
        setLoading(false);
      }
    },
    [apply]
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      setLoading(true);
      try {
        const result = await authApi.register(name, email, password);
        apply(result);
        return result;
      } finally {
        setLoading(false);
      }
    },
    [apply]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore — we drop client state regardless
    }
    clearToken();
    persistUser(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const me = await authApi.me();
      // Re-read role/companyId on app mount — defends against stale local state
      // after an Admin role/workspace change on the backend.
      const merged = { ...user, role: me.role, companyId: me.companyId, email: me.email };
      setUser(merged);
      persistUser(merged);
    } catch {
      clearToken();
      persistUser(null);
      setUser(null);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
    // We only re-run on mount; subsequent logins replace state via `apply`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function defaultRouteForRole(role: Role, companyId: number | null): string {
  if (role === 'Admin') return '/admin/dashboard';
  if (role === 'PM') return '/pm/dashboard';
  if (role === 'TeamMember' && companyId === null) return '/waiting';
  return '/member/dashboard';
}
