import React, { createContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authApi } from '../api/auth';
import { connectSocket, disconnectSocket } from '../api/socket';
import { isTokenExpired } from '../utils/jwt';
import { ROLE_MAP, ROLE_HOME_MAP, USER_ROLES } from '../constants/roles';

export { ROLE_MAP, ROLE_HOME_MAP, USER_ROLES };

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('voluntech_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('voluntech_profile');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('accessToken') || null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Normalized active role
  const normalizedRole = useMemo(() => {
    if (!user?.role) return null;
    return ROLE_MAP[user.role] || user.role.toLowerCase();
  }, [user?.role]);

  /**
   * Internal session clearer
   */
  const clearSession = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('voluntech_user');
    localStorage.removeItem('voluntech_profile');
    setUser(null);
    setProfile(null);
    setToken(null);
    setAuthError(null);
    disconnectSocket();
  }, []);

  /**
   * Re-fetches latest user and profile from /auth/me
   */
  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem('accessToken');
    if (!currentToken) {
      clearSession();
      return null;
    }

    try {
      const res = await authApi.getMe();
      if (res?.success && res.data) {
        const { user: refreshedUser, profile: refreshedProfile } = res.data;
        setUser(refreshedUser);
        setProfile(refreshedProfile);
        localStorage.setItem('voluntech_user', JSON.stringify(refreshedUser));
        if (refreshedProfile) {
          localStorage.setItem('voluntech_profile', JSON.stringify(refreshedProfile));
        }
        return { user: refreshedUser, profile: refreshedProfile };
      }
    } catch (err) {
      console.warn('Failed to refresh user profile:', err);
    }
    return null;
  }, [clearSession]);

  /**
   * Initial Session Handshake on App Mount
   */
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('accessToken');

      if (storedToken) {
        // If stored token is already expired according to JWT exp, attempt refresh
        if (isTokenExpired(storedToken, 30)) {
          try {
            const refreshRes = await authApi.refresh();
            const newToken = refreshRes?.data?.accessToken;
            if (newToken) {
              localStorage.setItem('accessToken', newToken);
              setToken(newToken);
            }
          } catch {
            clearSession();
            setLoading(false);
            return;
          }
        }

        try {
          const res = await authApi.getMe();
          if (res?.success && res.data) {
            const { user: currentUser, profile: currentProfile } = res.data;
            setUser(currentUser);
            setProfile(currentProfile);
            setToken(localStorage.getItem('accessToken'));
            localStorage.setItem('voluntech_user', JSON.stringify(currentUser));
            if (currentProfile) {
              localStorage.setItem('voluntech_profile', JSON.stringify(currentProfile));
            }
            connectSocket();
          } else {
            clearSession();
          }
        } catch {
          clearSession();
        }
      } else {
        clearSession();
      }

      setLoading(false);
    };

    initAuth();

    // ── Multi-Tab Session Synchronization ────────────────────────
    const handleStorageChange = (e) => {
      if (e.key === 'accessToken') {
        if (!e.newValue) {
          // Logged out in another tab
          clearSession();
        } else {
          // Logged in or rotated in another tab
          setToken(e.newValue);
          refreshUser();
        }
      }
      if (e.key === 'voluntech_user' && e.newValue) {
        try {
          setUser(JSON.parse(e.newValue));
        } catch {
          // Ignore parse errors
        }
      }
    };

    // ── Custom Events from Axios Interceptor ─────────────────────
    const handleUnauthorizedEvent = () => {
      clearSession();
    };

    const handleTokenRefreshedEvent = (e) => {
      const newToken = e.detail?.token;
      if (newToken) {
        setToken(newToken);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('voluntech:unauthorized', handleUnauthorizedEvent);
    window.addEventListener('voluntech:token_refreshed', handleTokenRefreshedEvent);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('voluntech:unauthorized', handleUnauthorizedEvent);
      window.removeEventListener('voluntech:token_refreshed', handleTokenRefreshedEvent);
    };
  }, [clearSession, refreshUser]);

  /**
   * Hydrates authenticated user state, profile, localStorage, and Socket.io after token issuance
   */
  const completeAuthenticatedSession = async (accessToken, loggedUser) => {
    setToken(accessToken);
    setUser(loggedUser);
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('voluntech_user', JSON.stringify(loggedUser));

    let userProfile = null;
    try {
      const meRes = await authApi.getMe();
      if (meRes?.data?.profile) {
        userProfile = meRes.data.profile;
        setProfile(userProfile);
        localStorage.setItem('voluntech_profile', JSON.stringify(userProfile));
      }
    } catch {
      // Profile fetch failure is non-fatal to login
    }

    connectSocket();
    const roleKey = ROLE_MAP[loggedUser.role] || loggedUser.role.toLowerCase();
    return { success: true, user: loggedUser, profile: userProfile, role: roleKey };
  };

  /**
   * User login handler
   */
  const login = async (email, password) => {
    setAuthError(null);
    try {
      const res = await authApi.login(email, password);
      if (res?.success && res.data) {
        const { accessToken, user: loggedUser } = res.data;
        return await completeAuthenticatedSession(accessToken, loggedUser);
      }
      const message = res?.message || 'Login failed';
      setAuthError(message);
      return { success: false, message };
    } catch (err) {
      const message = err?.message || 'Authentication failed. Please check your credentials.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  /**
   * Google Sign-In handler (logs in existing accounts or returns needsRegistration for new emails)
   */
  const loginWithGoogle = async (googlePayload) => {
    setAuthError(null);
    try {
      const res = await authApi.googleLogin(googlePayload);
      if (res?.success && res.data) {
        if (res.data.needsRegistration) {
          return {
            success: false,
            needsRegistration: true,
            googleProfile: res.data.googleProfile,
          };
        }
        const { accessToken, user: loggedUser } = res.data;
        return await completeAuthenticatedSession(accessToken, loggedUser);
      }
      const message = res?.message || 'Google sign-in failed.';
      setAuthError(message);
      return { success: false, message };
    } catch (err) {
      const message = err?.message || 'Google sign-in failed. Please try again.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  /**
   * User registration handler (does not auto-login; user proceeds to /login)
   */
  const register = async (userData) => {
    setAuthError(null);
    try {
      const res = await authApi.register(userData);
      if (res?.success && res.data) {
        clearSession();
        const { user: newUser, profile: newProfile } = res.data;
        const roleKey = ROLE_MAP[newUser?.role] || newUser?.role?.toLowerCase();
        return { success: true, user: newUser, profile: newProfile, role: roleKey };
      }
      const message = res?.message || 'Registration failed';
      setAuthError(message);
      return { success: false, message };
    } catch (err) {
      const message = err?.message || 'Registration failed. Please check the provided information.';
      setAuthError(message);
      return { success: false, message };
    }
  };

  /**
   * Logout handler
   */
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (e) {
      console.warn('Logout API notification failed (session cleared locally):', e);
    } finally {
      clearSession();
    }
  };

  /**
   * Updates state with local modifications (e.g. after updating profile skills)
   */
  const updateProfileLocally = useCallback((updatedFields) => {
    setProfile((prev) => {
      const merged = { ...prev, ...updatedFields };
      localStorage.setItem('voluntech_profile', JSON.stringify(merged));
      return merged;
    });
  }, []);

  /**
   * Checks if active user has any of the requested roles
   */
  const hasRole = useCallback(
    (allowedRoles = []) => {
      if (!normalizedRole) return false;
      const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
      if (rolesArray.length === 0) return true;

      return rolesArray.some((r) => {
        const normalizedTarget = ROLE_MAP[r] || r.toLowerCase();
        return normalizedTarget === normalizedRole;
      });
    },
    [normalizedRole]
  );

  /**
   * Checks if active profile possesses a specific permission flag
   */
  const hasPermission = useCallback(
    (permissionName) => {
      if (normalizedRole === USER_ROLES.SYSTEM_ADMIN) return true;
      if (!profile) return false;
      return Boolean(profile[permissionName]);
    },
    [normalizedRole, profile]
  );

  // Derived state flags
  const isSuspended = Boolean(user?.isSuspended);
  const isActive = Boolean(user?.isActive !== false);
  const isNgoApproved = Boolean(user?.role === 'NGO' && profile?.verificationStatus === 'Approved');
  const isNgoPending = Boolean(user?.role === 'NGO' && profile?.verificationStatus === 'Pending');

  const value = {
    // State
    user,
    profile,
    token,
    role: normalizedRole,
    rawRole: user?.role,
    isAuthenticated: Boolean(token && user),
    loading,
    authError,
    // Status flags
    isSuspended,
    isActive,
    isNgoApproved,
    isNgoPending,
    // Methods
    login,
    loginWithGoogle,
    register,
    logout,
    refreshUser,
    updateProfileLocally,
    hasRole,
    hasPermission,
    clearError: () => setAuthError(null),
    getHomeRoute: () => (normalizedRole ? ROLE_HOME_MAP[normalizedRole] || '/login' : '/login'),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
