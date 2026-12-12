'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  getUserRequest,
  loginRequest,
  logoutRequest,
  setUnauthorizedHandler,
} from '@/lib/api';
import {
  getStoredToken,
  removeStoredToken,
  setStoredToken,
  TOKEN_STORAGE_KEY,
} from '@/lib/storage';
import { ApiError, type User } from '@/types/auth';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  status: AuthStatus;
  networkError: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  retryAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [networkError, setNetworkError] = useState<string | null>(null);

  const clearLocalSession = useCallback(() => {
    removeStoredToken();
    setUser(null);
    setToken(null);
    setStatus('unauthenticated');
    setNetworkError(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearLocalSession();
      if (pathnameRef.current !== '/admin/login') {
        router.replace('/admin/login?expired=1');
      }
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearLocalSession, router]);

  const performValidation = useCallback(
    async (isCancelled?: () => boolean) => {
      const storedToken = getStoredToken();
      if (!storedToken) {
        if (!isCancelled?.()) {
          clearLocalSession();
        }
        return;
      }

      try {
        const currentUser = await getUserRequest(storedToken);
        if (isCancelled?.()) {
          return;
        }

        if (currentUser.role !== 'admin') {
          clearLocalSession();
          return;
        }

        setToken(storedToken);
        setUser(currentUser);
        setNetworkError(null);
        setStatus('authenticated');
      } catch (error) {
        if (isCancelled?.()) {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          clearLocalSession();
          return;
        }

        if (error instanceof ApiError && error.status === 0) {
          setToken(storedToken);
          setNetworkError(error.message);
          return;
        }

        clearLocalSession();
      }
    },
    [clearLocalSession],
  );

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => performValidation(() => cancelled));
    return () => {
      cancelled = true;
    };
  }, [performValidation]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== TOKEN_STORAGE_KEY && event.key !== null) {
        return;
      }

      const latestToken = getStoredToken();
      if (!latestToken) {
        clearLocalSession();
        if (pathnameRef.current?.startsWith('/admin') && pathnameRef.current !== '/admin/login') {
          router.replace('/admin/login');
        }
        return;
      }

      if (latestToken !== token) {
        setStatus('loading');
        setNetworkError(null);
        void performValidation();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [clearLocalSession, performValidation, router, token]);

  const login = useCallback(
    async (email: string, password: string) => {
      const response = await loginRequest(email, password);
      const { token: newToken, user: loggedInUser } = response.data;

      setStoredToken(newToken);

      if (loggedInUser.role !== 'admin') {
        try {
          await logoutRequest(newToken);
        } catch {
          // Tetap hapus token lokal meskipun request logout gagal
        }
        clearLocalSession();
        throw new ApiError(403, 'Akun ini tidak memiliki akses admin.');
      }

      setToken(newToken);
      setUser(loggedInUser);
      setNetworkError(null);
      setStatus('authenticated');
    },
    [clearLocalSession],
  );

  const logout = useCallback(async () => {
    const activeToken = token ?? getStoredToken();

    try {
      if (activeToken) {
        await logoutRequest(activeToken);
      }
    } catch {
      // Tetap lanjutkan proses logout lokal meskipun API gagal
    } finally {
      clearLocalSession();
      router.replace('/admin/login');
    }
  }, [clearLocalSession, router, token]);

  const retryAuth = useCallback(async () => {
    setStatus('loading');
    setNetworkError(null);
    await performValidation();
  }, [performValidation]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      status,
      networkError,
      login,
      logout,
      retryAuth,
    }),
    [login, logout, networkError, retryAuth, status, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return context;
}
