import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ApiError, clearCsrfToken, onRejectedRequest, refreshCsrfToken } from '../api/client';
import { authApi, settingsApi } from '../api/endpoints';
import type { UserProfile, UserSettings } from '../api/types';
import { createSessionEndCheck } from './sessionEnd';
import { getStartupSession } from './sessionStartup';

const PENDING_EMAIL_KEY = 'penny.pending-email';

export function readPendingEmail(): string {
  try {
    return sessionStorage.getItem(PENDING_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

export function writePendingEmail(email: string): void {
  try {
    if (email) {
      sessionStorage.setItem(PENDING_EMAIL_KEY, email);
    } else {
      sessionStorage.removeItem(PENDING_EMAIL_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

interface AuthContextValue {
  loading: boolean;
  user: UserProfile | null;
  twoFactorPending: boolean;
  settings: UserSettings | null;
  backendUnavailable: boolean;
  sessionCheckFailed: boolean;
  sessionEnded: boolean;
  refreshSession: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  setAuthenticatedUser: (user: UserProfile | null, twoFactorPending?: boolean) => void;
  updateProfile: (user: UserProfile) => void;
  setSettings: (settings: UserSettings | null) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [twoFactorPending, setTwoFactorPending] = useState(false);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [sessionCheckFailed, setSessionCheckFailed] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);

  const refreshSettings = useCallback(async () => {
    try {
      const s = await settingsApi.get();
      setSettings(s);
    } catch {
      // Non-fatal: settings may be unavailable while guest or temporarily unreachable
    }
  }, []);

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      await refreshCsrfToken();
      const session = await getStartupSession(authApi.getSession);
      setSessionCheckFailed(false);
      setBackendUnavailable(false);
      setUser(session.user);
      setTwoFactorPending(Boolean(session.two_factor_pending));
      if (session.user) {
        writePendingEmail('');
        await refreshSettings();
      } else {
        setSettings(null);
      }
    } catch (err) {
      setSessionCheckFailed(true);
      if (err instanceof ApiError && err.isServiceUnavailable) {
        setBackendUnavailable(true);
      }
      // A failed check cannot prove that the browser session ended.
    } finally {
      setLoading(false);
    }
  }, [refreshSettings]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const isSignedIn = user !== null;
  useEffect(() => {
    if (!isSignedIn) return;
    // Sessions expire while a page is open; show the sign-in page instead of errors.
    return onRejectedRequest(
      createSessionEndCheck(authApi.getSession, () => {
        setUser(null);
        setTwoFactorPending(false);
        setSettings(null);
        setSessionEnded(true);
      })
    );
  }, [isSignedIn]);

  const setAuthenticatedUser = useCallback(
    (nextUser: UserProfile | null, nextTwoFactorPending = false) => {
      setUser(nextUser);
      setTwoFactorPending(nextTwoFactorPending);
      setBackendUnavailable(false);
      setSessionCheckFailed(false);
      setSessionEnded(false);
      if (nextUser) {
        writePendingEmail('');
        void refreshSettings();
      } else {
        setSettings(null);
      }
    },
    [refreshSettings]
  );

  const signOut = useCallback(async () => {
    await authApi.logout();
    clearCsrfToken();
    setUser(null);
    setTwoFactorPending(false);
    setSettings(null);
    setSessionCheckFailed(false);
    setSessionEnded(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        loading,
        user,
        twoFactorPending,
        settings,
        backendUnavailable,
        sessionCheckFailed,
        sessionEnded,
        refreshSession,
        refreshSettings,
        setAuthenticatedUser,
        updateProfile: setUser,
        setSettings,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
