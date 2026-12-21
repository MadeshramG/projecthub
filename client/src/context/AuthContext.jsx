import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { setAccessToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  const bootstrapSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authService.refresh();
      const data = res?.data;
      if (data?.accessToken && data?.user) {
        setAccessToken(data.accessToken);
        setUser(data.user);
        setProfile(data.profile || null);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    bootstrapSession();
  }, [bootstrapSession, clearSession]);

  const applyAuthData = (data) => {
    setAccessToken(data.accessToken);
    setUser(data.user);
    setProfile(data.profile || null);
  };

  const refreshMe = useCallback(async () => {
    const res = await authService.getMe();
    if (res?.data) {
      setUser(res.data.user);
      setProfile(res.data.profile || null);
    }
  }, []);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    applyAuthData(res.data);
    return res.data;
  };

  const registerStudent = async (payload) => {
    const res = await authService.registerStudent(payload);
    applyAuthData(res.data);
    return res.data;
  };

  const registerOrganization = async (payload) => {
    const res = await authService.registerOrganization(payload);
    applyAuthData(res.data);
    return res.data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        setProfile,
        loading,
        isAuthenticated: Boolean(user),
        login,
        registerStudent,
        registerOrganization,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
