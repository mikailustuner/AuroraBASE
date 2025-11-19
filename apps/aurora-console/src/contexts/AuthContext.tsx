import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authApi, User, LoginResponse } from '../api/auth';
import toast from 'react-hot-toast';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<LoginResponse>;
  verify2FA: (username: string, code: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

  useEffect(() => {
    // Check if user is already logged in (sadece bir kez çalış)
    if (hasCheckedAuth) {
      return;
    }

    const checkAuth = async () => {
      setHasCheckedAuth(true);
      const token = localStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (!token && !refreshToken) {
        setIsLoading(false);
        return;
      }

      if (token) {
        try {
          const userData = await authApi.getMe();
          setUser(userData);
          setIsLoading(false);
          return;
        } catch (error: any) {
          // Token invalid or expired, will try refresh below
          console.warn('[AuthContext] Access token invalid, will try refresh', {
            error: error.message,
            status: error.response?.status,
          });
        }
      }

      // Try refresh token if access token failed or doesn't exist
      if (refreshToken) {
        try {
          console.log('[AuthContext] Attempting token refresh in checkAuth');
          const response = await authApi.refreshToken({ refreshToken });
          localStorage.setItem('accessToken', response.accessToken);
          localStorage.setItem('refreshToken', response.refreshToken);
          const userData = await authApi.getMe();
          setUser(userData);
          console.log('[AuthContext] Token refresh successful in checkAuth');
        } catch (refreshError: any) {
          // Refresh failed, clear storage
          console.warn('[AuthContext] Refresh token failed in checkAuth, clearing storage', {
            error: refreshError.message,
            status: refreshError.response?.status,
          });
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          setUser(null);
        }
      } else {
        // No refresh token, clear access token too
        localStorage.removeItem('accessToken');
        setUser(null);
      }
      
      setIsLoading(false);
    };

    checkAuth();
  }, [hasCheckedAuth]);

  const login = async (username: string, password: string): Promise<LoginResponse> => {
    try {
      const response = await authApi.login({ username, password });
      
      if (response.requires2FA) {
        return response;
      }

      // Clear old tokens first to avoid using stale refresh tokens
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');

      // Store new tokens SYNCHRONOUSLY (localStorage is synchronous)
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);

      console.log('[AuthContext] Tokens stored after login', {
        accessTokenLength: response.accessToken.length,
        refreshTokenLength: response.refreshToken.length,
        accessTokenPreview: response.accessToken.substring(0, 30) + '...',
        refreshTokenPreview: response.refreshToken.substring(0, 30) + '...',
      });

      // Verify tokens are in localStorage immediately
      const storedAccessToken = localStorage.getItem('accessToken');
      const storedRefreshToken = localStorage.getItem('refreshToken');
      
      if (!storedAccessToken || storedAccessToken !== response.accessToken) {
        console.error('[AuthContext] Access token not properly stored in localStorage', {
          expected: response.accessToken.substring(0, 30) + '...',
          actual: storedAccessToken?.substring(0, 30) + '...',
        });
        throw new Error('Failed to store access token');
      }
      
      // Get user info with the new access token
      // No delay needed - localStorage is synchronous
      try {
        const userData = await authApi.getMe();
        setUser(userData);
        console.log('[AuthContext] User info retrieved successfully after login');
        // Login başarılı, checkAuth'un tekrar çalışmasını engelle
        setHasCheckedAuth(true);
      } catch (getMeError: any) {
        // If getMe fails, it might be a token validation issue
        console.error('[AuthContext] Failed to get user info immediately after login', {
          error: getMeError.message,
          response: getMeError.response?.data,
          status: getMeError.response?.status,
          storedAccessToken: storedAccessToken?.substring(0, 30) + '...',
        });
        // Clear tokens if getMe fails
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        throw getMeError; // Fail the login if getMe fails
      }

      toast.success('Logged in successfully');
      return response;
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Login failed');
      throw error;
    }
  };

  const verify2FA = async (username: string, code: string): Promise<LoginResponse> => {
    try {
      const response = await authApi.verify2FA({ username, code });
      
      // Clear old tokens first to avoid using stale refresh tokens
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');

      // Store new tokens SYNCHRONOUSLY (localStorage is synchronous)
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);

      console.log('[AuthContext] Tokens stored after 2FA', {
        accessTokenLength: response.accessToken.length,
        refreshTokenLength: response.refreshToken.length,
        accessTokenPreview: response.accessToken.substring(0, 30) + '...',
        refreshTokenPreview: response.refreshToken.substring(0, 30) + '...',
      });

      // Verify tokens are in localStorage immediately
      const storedAccessToken = localStorage.getItem('accessToken');
      const storedRefreshToken = localStorage.getItem('refreshToken');
      
      if (!storedAccessToken || storedAccessToken !== response.accessToken) {
        console.error('[AuthContext] Access token not properly stored in localStorage after 2FA', {
          expected: response.accessToken.substring(0, 30) + '...',
          actual: storedAccessToken?.substring(0, 30) + '...',
        });
        throw new Error('Failed to store access token');
      }
      
      // Get user info with the new access token
      // No delay needed - localStorage is synchronous
      try {
        const userData = await authApi.getMe();
        setUser(userData);
        console.log('[AuthContext] User info retrieved successfully after 2FA');
        // Login başarılı, checkAuth'un tekrar çalışmasını engelle
        setHasCheckedAuth(true);
      } catch (getMeError: any) {
        // If getMe fails, it might be a token validation issue
        console.error('[AuthContext] Failed to get user info immediately after 2FA', {
          error: getMeError.message,
          response: getMeError.response?.data,
          status: getMeError.response?.status,
          storedAccessToken: storedAccessToken?.substring(0, 30) + '...',
        });
        // Clear tokens if getMe fails
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        throw getMeError; // Fail the login if getMe fails
      }

      toast.success('Logged in successfully');
      return response;
    } catch (error: any) {
      toast.error(error.response?.data?.message || '2FA verification failed');
      throw error;
    }
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      setUser(null);
      setHasCheckedAuth(false); // Logout sonrası checkAuth'un tekrar çalışmasına izin ver
      toast.success('Logged out successfully');
    }
  };

  const refreshUser = async () => {
    try {
      const userData = await authApi.getMe();
      setUser(userData);
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        verify2FA,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};