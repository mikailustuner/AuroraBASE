export interface TokenPayload {
  sub: string;
  username: string;
  type: 'access' | 'refresh';
}

export interface AuthContext {
  userId: string;
  username: string;
  projectId?: string;
}

export interface ServiceAuthToken {
  service: string;
  token: string;
  expiresAt: Date;
}

