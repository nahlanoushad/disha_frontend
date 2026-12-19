import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { hasModulePermission, isSuperAdminUser } from '../constants/adminPermissions.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('disha_admin_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const logout = () => {
    localStorage.removeItem('disha_admin_token');
    setToken(null);
    setAdmin(null);
    setAuthError(null);
  };

  // Initialize and verify token on app startup
  useEffect(() => {
    const verifyExistingSession = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const urlToken = urlParams.get('test_admin_token');
      if (urlToken) {
        localStorage.setItem('disha_admin_token', urlToken);
      }
      const storedToken = urlToken || localStorage.getItem('disha_admin_token');
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.getMe(storedToken);
        if (response.data && response.data.admin) {
          setAdmin(response.data.admin);
          setToken(storedToken);
        } else {
          logout();
        }
      } catch (err) {
        console.warn('Session verification failed, logging out:', err.message);
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    verifyExistingSession();
  }, []);

  const login = async (email, password) => {
    setAuthError(null);
    // Clear any previous administrator session before authenticating a new account
    localStorage.removeItem('disha_admin_token');
    setToken(null);
    setAdmin(null);

    try {
      const response = await api.login(email, password);
      const authToken = response.token;
      let adminData = response.data.admin;

      localStorage.setItem('disha_admin_token', authToken);
      setToken(authToken);

      // Refresh from GET /api/auth/me so backend MongoDB state is the source of truth
      try {
        const meResponse = await api.getMe(authToken);
        if (meResponse?.data?.admin) {
          adminData = meResponse.data.admin;
        }
      } catch {
        // Fallback to login payload if immediate /me call fails transiently
      }

      setAdmin(adminData);
      return adminData;
    } catch (err) {
      logout();
      setAuthError(err.message);
      throw err;
    }
  };

  const refreshProfile = async () => {
    const currentToken = token || localStorage.getItem('disha_admin_token');
    if (!currentToken) return null;
    try {
      const response = await api.getMe(currentToken);
      if (response.data && response.data.admin) {
        setAdmin(response.data.admin);
        return response.data.admin;
      }
    } catch (err) {
      console.error('Failed to refresh admin profile:', err.message);
      throw err;
    }
  };

  const isSuperAdmin = isSuperAdminUser(admin);
  const permissions = isSuperAdmin
    ? []
    : Array.isArray(admin?.permissions)
      ? admin.permissions
      : [];

  const hasPermission = useCallback(
    (permissionKey) => hasModulePermission(admin, permissionKey),
    [admin]
  );

  const value = {
    admin,
    token,
    role: admin?.role || null,
    assignedCollege: admin?.assignedCollege || null,
    permissions: isSuperAdmin ? admin?.permissions || [] : permissions,
    isSuperAdmin,
    hasPermission,
    isAuthenticated: !!admin && !!token,
    isLoading,
    authError,
    setAuthError,
    login,
    logout,
    refreshProfile
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
