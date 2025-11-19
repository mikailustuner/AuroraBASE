import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4600',
});

// Refresh token işlemini serialize etmek için promise
let refreshTokenPromise: Promise<any> | null = null;

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    // Token yoksa ve auth gerektiren endpoint ise, login'e yönlendir
    if (config.url && !config.url.includes('/auth/login') && !config.url.includes('/auth/verify-2fa')) {
      console.warn('[API] No access token found for authenticated request', {
        url: config.url,
      });
      // Login sayfasındaysak yönlendirme yapma
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
  }
  return config;
});

// Handle 401 errors and token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // 429 (Too Many Requests) hatası için retry yapma, direkt reject et
    if (error.response?.status === 429) {
      console.warn('[API] Rate limit exceeded (429), not retrying', {
        url: error.config?.url,
        method: error.config?.method,
      });
      return Promise.reject(error);
    }

    const originalRequest = error.config;

    // Only retry if it's a 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      const currentAccessToken = localStorage.getItem('accessToken');
      const currentRefreshToken = localStorage.getItem('refreshToken');
      
      console.log('[API] Received 401 error, attempting refresh', {
        url: originalRequest.url,
        method: originalRequest.method,
        hasAccessToken: !!currentAccessToken,
        hasRefreshToken: !!currentRefreshToken,
        accessTokenPreview: currentAccessToken?.substring(0, 30) + '...',
        refreshTokenPreview: currentRefreshToken?.substring(0, 30) + '...',
      });
      
      // Eğer access token yoksa, refresh token da yoksa, direkt login'e yönlendir
      if (!currentAccessToken && !currentRefreshToken) {
        console.warn('[API] No tokens available, redirecting to login');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
      
      originalRequest._retry = true;

      // Don't retry refresh token endpoint itself
      if (originalRequest.url?.includes('/auth/refresh')) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(error);
      }

      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        // Eğer zaten bir refresh token işlemi devam ediyorsa, onu bekle
        if (refreshTokenPromise) {
          console.log('[API] Refresh token already in progress, waiting...');
          try {
            await refreshTokenPromise;
            // Refresh tamamlandı, yeni token ile isteği tekrar dene
            const newAccessToken = localStorage.getItem('accessToken');
            if (newAccessToken) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
              return api(originalRequest);
            }
          } catch (error) {
            // Refresh başarısız oldu, login'e yönlendir
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login';
            }
            return Promise.reject(error);
          }
        }

        // Yeni refresh token işlemi başlat
        console.log('[API] Attempting token refresh', {
          refreshTokenLength: refreshToken.length,
          refreshTokenPreview: refreshToken.substring(0, 30) + '...',
          originalUrl: originalRequest.url,
          originalMethod: originalRequest.method,
        });

        refreshTokenPromise = (async () => {
          try {
            const response = await axios.post(
              `${import.meta.env.VITE_API_URL || 'http://localhost:4600'}/auth/refresh`,
              { refreshToken },
              {
                // Don't use the interceptor for refresh token request
                headers: {
                  'Content-Type': 'application/json',
                },
              },
            );
            const { accessToken, refreshToken: newRefreshToken } = response.data;
            console.log('[API] Token refresh successful', {
              newAccessTokenLength: accessToken.length,
              newRefreshTokenLength: newRefreshToken.length,
            });
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', newRefreshToken);
            return { accessToken, refreshToken: newRefreshToken };
          } catch (refreshError: any) {
            // Refresh failed, redirect to login
            console.warn('[API] Token refresh failed', {
              error: refreshError.message,
              response: refreshError.response?.data,
              refreshTokenPreview: refreshToken.substring(0, 30) + '...',
            });
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            // Only redirect if we're not already on login page
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login';
            }
            throw refreshError;
          } finally {
            // İşlem tamamlandı, promise'i temizle
            refreshTokenPromise = null;
          }
        })();

        try {
          const { accessToken } = await refreshTokenPromise;
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      } else {
        // No refresh token, redirect to login
        console.warn('[API] No refresh token available, redirecting to login');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }

    // 401 hatası ve refresh token yoksa veya refresh başarısız olduysa, login'e yönlendir
    if (error.response?.status === 401) {
      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken || (originalRequest._retry && !refreshTokenPromise)) {
        // Refresh token yoksa veya zaten retry yapıldıysa ve refresh promise yoksa, login'e yönlendir
        console.warn('[API] 401 error and no valid refresh token, redirecting to login');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        // Sayfayı yenile ki AuthContext state'i güncellensin
        if (!window.location.pathname.includes('/login')) {
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  },
);