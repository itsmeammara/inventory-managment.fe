import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import axiosClient, {
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  getStoredUser,
  setAuthSession,
} from '../api/axiosClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => Boolean(getAccessToken() || getRefreshToken()));

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (getAccessToken() || refreshToken) {
        await axiosClient.post('/api/auth/logout', { refresh_token: refreshToken });
      }
    } catch {
      // Ignore network errors during logout cleanup
    } finally {
      clearAuthSession();
      setUser(null);
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const response = await axiosClient.post('/api/auth/login', {
      username,
      password,
    });
    const { access_token, refresh_token, user: userData } = response.data || {};
    if (access_token && userData) {
      setAuthSession({
        accessToken: access_token,
        refreshToken: refresh_token,
        user: userData,
      });
      setUser(userData);
    }
    return response.data;
  }, []);

  useEffect(() => {
    const handleForcedLogout = () => {
      clearAuthSession();
      setUser(null);
      setLoading(false);
    };
    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, []);

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      const hasToken = Boolean(getAccessToken() || getRefreshToken());
      if (!hasToken) {
        clearAuthSession();
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await axiosClient.get('/api/auth/me');
        const verifiedUser = res.data?.user;
        if (active && verifiedUser) {
          setAuthSession({ user: verifiedUser });
          setUser(verifiedUser);
        }
      } catch {
        clearAuthSession();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    verifySession();
    return () => {
      active = false;
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: Boolean(user && (getAccessToken() || getRefreshToken())),
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
