import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { USER_ROLES } from '../utils/clinicHelpers';

const AUTH_STORAGE_KEY = 'medislot_auth';

const EMPTY_AUTH = {
  user: null,
  token: null,
  role: null,
};

function normalizeRole(role) {
  return USER_ROLES.includes(role) ? role : null;
}

function loadInitialAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return EMPTY_AUTH;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.token) {
      return EMPTY_AUTH;
    }
    return {
      user: parsed.user ?? null,
      token: parsed.token ?? null,
      role: normalizeRole(parsed.role ?? parsed.user?.role),
    };
  } catch {
    return EMPTY_AUTH;
  }
}

export const AuthContext = createContext({
  user: null,
  token: null,
  role: null,
  login: () => {},
  logout: () => {},
});

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadInitialAuth);

  const login = useCallback((payload, maybeToken, maybeRole) => {
    const rawRole =
      payload && typeof payload === 'object' && 'token' in payload
        ? (payload.role ?? payload.user?.role ?? null)
        : (maybeRole ?? payload?.role ?? null);

    const nextAuth =
      payload && typeof payload === 'object' && 'token' in payload
        ? {
            user: payload.user ?? null,
            token: payload.token ?? null,
            role: normalizeRole(rawRole),
          }
        : {
            user: payload ?? null,
            token: maybeToken ?? null,
            role: normalizeRole(rawRole),
          };

    setAuth(nextAuth);
    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
    } catch {
      // Storage may be disabled in private browsing contexts
    }
  }, []);

  const logout = useCallback(() => {
    setAuth(EMPTY_AUTH);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors on cleanup
    }
  }, []);

  const value = useMemo(
    () => ({
      user: auth.user,
      token: auth.token,
      role: auth.role,
      login,
      logout,
    }),
    [auth.user, auth.token, auth.role, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
