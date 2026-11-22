import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth';
import { connectSocket, disconnectSocket } from '../api/socket';

export const AuthContext = createContext(null);

// Role mapping helper: normalize roles between backend model strings and frontend keys
export const ROLE_MAP = {
  // Backend string -> Normalized key
  Student: 'volunteer',
  NGO: 'ngo',
  UniversityAdmin: 'university_admin',
  SystemAdmin: 'system_admin',
  // Direct shortcuts
  volunteer: 'volunteer',
  ngo: 'ngo',
  university_admin: 'university_admin',
  system_admin: 'system_admin',
};

// Route home mapping based on role
export const ROLE_HOME_MAP = {
  volunteer: '/student/dashboard',
  ngo: '/ngo/dashboard',
  university_admin: '/admin/dashboard',
  system_admin: '/admin/dashboard',
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('voluntech_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('accessToken') || null);
  const [loading, setLoading] = useState(true);

  // Normalize current user role
  const normalizedRole = user?.role ? (ROLE_MAP[user.role] || user.role.toLowerCase()) : null;

  // Initialize or verify session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('accessToken');
      if (storedToken) {
        try {
          const res = await authApi.getMe();
          if (res?.success && res.data) {
            setUser(res.data.user);
            setProfile(res.data.profile);
            localStorage.setItem('voluntech_user', JSON.stringify(res.data.user));
            connectSocket();
          }
        } catch (err) {
          console.warn('Initial session check failed:', err?.message);
          localStorage.removeItem('accessToken');
          localStorage.removeItem('voluntech_user');
          setUser(null);
          setProfile(null);
          setToken(null);
        }
      }
      setLoading(false);
    };

    initAuth();

    // Listen to unauthorized global events from Axios interceptor
    const handleUnauthorized = () => {
      setUser(null);
      setProfile(null);
      setToken(null);
      disconnectSocket();
    };

    window.addEventListener('voluntech:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('voluntech:unauthorized', handleUnauthorized);
    };
  }, []);

  /**
   * Login handler
   */
  const login = async (email, password) => {
    const res = await authApi.login(email, password);
    if (res?.success && res.data) {
      const { accessToken, user: loggedUser } = res.data;
      setToken(accessToken);
      setUser(loggedUser);
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('voluntech_user', JSON.stringify(loggedUser));

      // Fetch accompanying profile
      try {
        const meRes = await authApi.getMe();
        if (meRes?.data?.profile) {
          setProfile(meRes.data.profile);
        }
      } catch {
        // Non-blocking profile load
      }

      connectSocket();
      return { success: true, user: loggedUser, role: ROLE_MAP[loggedUser.role] };
    }
    return { success: false, message: res?.message || 'Login failed' };
  };

  /**
   * Registration handler
   */
  const register = async (userData) => {
    const res = await authApi.register(userData);
    if (res?.success && res.data) {
      const { accessToken, user: newUser, profile: newProfile } = res.data;
      setToken(accessToken);
      setUser(newUser);
      setProfile(newProfile);
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('voluntech_user', JSON.stringify(newUser));
      connectSocket();
      return { success: true, user: newUser, role: ROLE_MAP[newUser.role] };
    }
    return { success: false, message: res?.message || 'Registration failed' };
  };

  /**
   * Logout handler
   */
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      console.warn('Logout API error:', e);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('voluntech_user');
      setUser(null);
      setProfile(null);
      setToken(null);
      disconnectSocket();
    }
  };

  /**
   * Re-fetches latest profile & user info
   */
  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.getMe();
      if (res?.success && res.data) {
        setUser(res.data.user);
        setProfile(res.data.profile);
        localStorage.setItem('voluntech_user', JSON.stringify(res.data.user));
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  }, []);

  /**
   * Check if current user has any of the specified roles
   */
  const hasRole = (allowedRoles = []) => {
    if (!normalizedRole) return false;
    return allowedRoles.some(
      (r) => ROLE_MAP[r] === normalizedRole || r.toLowerCase() === normalizedRole
    );
  };

  const value = {
    user,
    profile,
    token,
    role: normalizedRole,
    rawRole: user?.role,
    isAuthenticated: Boolean(token && user),
    loading,
    login,
    register,
    logout,
    refreshUser,
    hasRole,
    getHomeRoute: () => (normalizedRole ? ROLE_HOME_MAP[normalizedRole] || '/login' : '/login'),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
