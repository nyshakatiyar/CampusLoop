import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './authContext';
import {
  currentUserRequest,
  loginRequest,
  registerRequest,
} from '../api/authApi';
import {
  getApiError,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from '../api/client';

const readStoredUser = () => {
  try {
    const stored = window.localStorage.getItem(USER_STORAGE_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    window.localStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => window.localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(Boolean(token));

  const clearSession = useCallback(() => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleExpiredSession = () => {
      const wasAuthenticated = Boolean(window.localStorage.getItem(TOKEN_STORAGE_KEY));
      clearSession();
      if (wasAuthenticated) toast.error('Your session expired. Please sign in again.');
    };
    window.addEventListener('campusloop:session-expired', handleExpiredSession);
    return () => window.removeEventListener('campusloop:session-expired', handleExpiredSession);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await currentUserRequest();
        if (!active) return;
        const nextUser = response.data.user;
        setUser(nextUser);
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };
    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession, token]);

  const acceptAuthResponse = useCallback((response) => {
    const { token: nextToken, user: nextUser } = response.data;
    window.localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      const response = await loginRequest(credentials);
      const nextUser = acceptAuthResponse(response);
      toast.success(`Welcome back, ${nextUser.name.split(' ')[0]}.`);
      return nextUser;
    } catch (error) {
      throw getApiError(error);
    }
  }, [acceptAuthResponse]);

  const register = useCallback(async (details) => {
    try {
      const response = await registerRequest(details);
      const nextUser = acceptAuthResponse(response);
      toast.success('Your CampusLoop account is ready.');
      return nextUser;
    } catch (error) {
      throw getApiError(error);
    }
  }, [acceptAuthResponse]);

  const logout = useCallback(() => {
    clearSession();
    toast.success('You have been signed out.');
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, token, loading, isAuthenticated: Boolean(user && token), login, register, logout }),
    [user, token, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
