import jwt, { SignOptions } from 'jsonwebtoken';
import { TokenPayload } from './types';

export interface JWTConfig {
  secret: string;
  expiresIn: string | number;
}

export function signToken(payload: TokenPayload, config: JWTConfig): string {
  // StringValue is a branded type from jsonwebtoken, but string values like "15m", "1h" are valid
  // We pass options directly to avoid type issues with StringValue
  return jwt.sign(payload, config.secret, { 
    expiresIn: config.expiresIn as any 
  });
}

export function verifyToken(token: string, secret: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, secret);
    return decoded as unknown as TokenPayload;
  } catch (error: any) {
    // Daha detaylı hata mesajı
    const errorMessage = error.name === 'JsonWebTokenError' 
      ? `JWT Error: ${error.message}`
      : error.name === 'TokenExpiredError'
      ? `Token expired: ${error.message}`
      : `Token verification failed: ${error.message}`;
    throw new Error(errorMessage);
  }
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7);
}

