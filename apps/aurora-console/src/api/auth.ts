import { api } from './client';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  requires2FA?: boolean;
  qrCode?: string;
}

export interface Verify2FARequest {
  username: string;
  code: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface User {
  id: string;
  username: string;
}

export const authApi = {
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/login', data);
    return response.data;
  },

  verify2FA: async (data: Verify2FARequest): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/verify-2fa', data);
    return response.data;
  },

  refreshToken: async (data: RefreshTokenRequest): Promise<LoginResponse> => {
    const response = await api.post<LoginResponse>('/auth/refresh', data);
    return response.data;
  },

  logout: async (refreshToken: string): Promise<void> => {
    await api.post('/auth/logout', { refreshToken });
  },

  getMe: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');
    return response.data;
  },

  setup2FA: async (): Promise<{ secret: string; qrCode: string }> => {
    const response = await api.post<{ secret: string; qrCode: string }>('/auth/setup-2fa');
    return response.data;
  },

  enable2FA: async (code: string): Promise<void> => {
    await api.post('/auth/enable-2fa', { code });
  },
};

