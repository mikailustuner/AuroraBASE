import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { sign, verify, type SignOptions } from 'jsonwebtoken';
import { randomBytes } from 'crypto';
import { TotpService } from './totp.service';
import { CacheService } from '../common/cache/cache.service';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  requires2FA?: boolean;
  qrCode?: string;
}

type TokenExpiry = NonNullable<SignOptions['expiresIn']>;

export interface TokenPayload {
  sub: string;
  username: string;
  type: 'access' | 'refresh';
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly totp: TotpService,
    private readonly cache: CacheService,
  ) {}

  async login(username: string, password: string): Promise<LoginResponse> {
    const expectedUsername = this.config.get<string>('auth.postgresUser');
    const expectedPassword = this.config.get<string>('auth.postgresPassword');

    if (username !== expectedUsername || password !== expectedPassword) {
      throw new UnauthorizedException('Invalid credentials');
    }

    let adminUser = await this.prisma.adminUser.findUnique({
      where: { username },
    });

    if (!adminUser) {
      adminUser = await this.prisma.adminUser.create({
        data: { username },
      });
    }

    if (adminUser.totpEnabled && adminUser.totpSecret) {
      const tempToken = randomBytes(32).toString('hex');
      await this.cache.set(`2fa:${username}`, { userId: adminUser.id, username }, 300);

      return {
        accessToken: '',
        refreshToken: '',
        expiresIn: 0,
        requires2FA: true,
      };
    }

    const tokens = await this.generateTokens(adminUser.id, username);

    await this.prisma.adminUser.update({
      where: { id: adminUser.id },
      data: { lastLogin: new Date() },
    });

    return tokens;
  }

  async verify2FA(username: string, code: string): Promise<LoginResponse> {
    const tempSession = await this.cache.get<{ userId: string; username: string }>(`2fa:${username}`);

    if (!tempSession) {
      throw new UnauthorizedException('No pending 2FA verification. Please login first.');
    }

    const adminUser = await this.prisma.adminUser.findUnique({
      where: { username },
    });

    if (!adminUser || !adminUser.totpEnabled || !adminUser.totpSecret) {
      throw new UnauthorizedException('2FA not enabled or user not found');
    }

    const isValid = this.totp.verifyToken(adminUser.totpSecret, code);
    if (!isValid) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    await this.cache.delete(`2fa:${username}`);

    const tokens = await this.generateTokens(adminUser.id, username);

    await this.prisma.adminUser.update({
      where: { id: adminUser.id },
      data: { lastLogin: new Date() },
    });

    return tokens;
  }

  async setup2FA(username: string): Promise<{ secret: string; qrCode: string }> {
    const adminUser = await this.prisma.adminUser.findUnique({
      where: { username },
    });

    if (!adminUser) {
      throw new UnauthorizedException('User not found');
    }

    const { secret, otpauthUrl } = this.totp.generateSecret(username);
    const qrCode = await this.totp.generateQRCode(otpauthUrl);

    await this.prisma.adminUser.update({
      where: { id: adminUser.id },
      data: { totpSecret: secret },
    });

    return { secret, qrCode };
  }

  async enable2FA(username: string, code: string): Promise<void> {
    const adminUser = await this.prisma.adminUser.findUnique({
      where: { username },
    });

    if (!adminUser || !adminUser.totpSecret) {
      throw new UnauthorizedException('2FA not set up');
    }

    const isValid = this.totp.verifyToken(adminUser.totpSecret, code);
    if (!isValid) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    await this.prisma.adminUser.update({
      where: { id: adminUser.id },
      data: { totpEnabled: true },
    });
  }

  private async generateTokens(userId: string, username: string): Promise<LoginResponse> {
    const jwtSecret = this.config.get<string>('auth.jwtSecret');
    if (!jwtSecret) {
      throw new Error('JWT secret is not configured');
    }

    const jwtRefreshSecret = this.config.get<string>('auth.jwtRefreshSecret');
    if (!jwtRefreshSecret) {
      throw new Error('JWT refresh secret is not configured');
    }

    const expiresIn = (this.config.get<string>('auth.jwtExpiresIn') ?? '15m') as TokenExpiry;
    const refreshExpiresIn = (this.config.get<string>('auth.jwtRefreshExpiresIn') ?? '7d') as TokenExpiry;

    const accessPayload: TokenPayload = {
      sub: userId,
      username,
      type: 'access',
    };

    const refreshPayload: TokenPayload = {
      sub: userId,
      username,
      type: 'refresh',
    };

    const accessToken = sign(accessPayload, jwtSecret, { expiresIn });
    
    // RefreshToken'a unique bir identifier ekle (collision'ı önlemek için)
    let uniqueId = randomBytes(16).toString('hex');
    let refreshPayloadWithId: TokenPayload & { jti: string } = {
      ...refreshPayload,
      jti: uniqueId,
    };
    let signedRefreshToken = sign(refreshPayloadWithId, jwtRefreshSecret, { expiresIn: refreshExpiresIn });

    const expiresInSeconds = this.parseExpiresIn(expiresIn);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Retry mekanizması: Eğer unique constraint hatası alırsak, tekrar dene
    let retries = 3;
    let sessionCreated = false;
    while (retries > 0) {
      try {
        const session = await this.prisma.session.create({
          data: {
            adminUserId: userId,
            refreshToken: signedRefreshToken,
            expiresAt,
          },
        });
        this.logger.log('Session created successfully', {
          sessionId: session.id,
          userId,
          expiresAt: session.expiresAt.toISOString(),
        });
        sessionCreated = true;
        break; // Başarılı, döngüden çık
      } catch (error: any) {
        if (error.code === 'P2002' && error.meta?.target?.includes('refreshToken')) {
          // Unique constraint hatası, yeni token oluştur
          retries--;
          this.logger.warn('Token collision detected, retrying with new token', {
            retriesLeft: retries,
            error: error.message,
          });
          if (retries === 0) {
            this.logger.error('Failed to create session after retries', error);
            throw new Error('Failed to create session: token collision');
          }
          // Yeni unique ID ile token oluştur
          uniqueId = randomBytes(16).toString('hex');
          refreshPayloadWithId = {
            ...refreshPayload,
            jti: uniqueId,
          };
          signedRefreshToken = sign(refreshPayloadWithId, jwtRefreshSecret, { expiresIn: refreshExpiresIn });
        } else {
          // Başka bir hata, logla ve fırlat
          this.logger.error('Failed to create session', {
            error: error.message,
            code: error.code,
            userId,
          });
          throw error;
        }
      }
    }

    if (!sessionCreated) {
      throw new Error('Failed to create session after all retries');
    }

    return {
      accessToken,
      refreshToken: signedRefreshToken,
      expiresIn: expiresInSeconds,
    };
  }

  async refreshToken(refreshToken: string): Promise<LoginResponse> {
    const jwtRefreshSecret = this.config.get<string>('auth.jwtRefreshSecret');

    if (!jwtRefreshSecret) {
      throw new UnauthorizedException('JWT refresh secret is not configured');
    }

    try {
      // Token'ı verify et
      let decoded: any;
      try {
        decoded = verify(refreshToken, jwtRefreshSecret);
      } catch (verifyError: any) {
        this.logger.warn('Token verification failed', {
          error: verifyError.message,
          name: verifyError.name,
        });
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      // Payload'ı al (jti field'ı optional olabilir - eski token'lar için)
      const payload = decoded as unknown as TokenPayload & { jti?: string };

      if (payload.type !== 'refresh') {
        this.logger.warn('Invalid token type', { type: payload.type });
        throw new UnauthorizedException('Invalid token type');
      }

      // Session'ı bul - refreshToken'a göre ara
      // Önce tüm session'ları kontrol et (debug için)
      const allSessions = await this.prisma.session.findMany({
        where: {
          adminUserId: payload.sub,
          expiresAt: { gt: new Date() },
        },
        select: {
          id: true,
          refreshToken: true,
          expiresAt: true,
        },
        take: 5, // Son 5 session'ı göster
        orderBy: {
          createdAt: 'desc',
        },
      });

      // Token'ları karşılaştır (ilk 50 karakter)
      const incomingTokenPreview = refreshToken.substring(0, 50);
      const sessionTokenPreviews = allSessions.map(s => s.refreshToken.substring(0, 50));

      this.logger.log('Looking for refresh token', {
        userId: payload.sub,
        tokenLength: refreshToken.length,
        incomingTokenPreview,
        availableSessions: allSessions.length,
        sessionTokenPreviews,
        sessionIds: allSessions.map(s => s.id),
        tokenMatches: sessionTokenPreviews.map((preview, idx) => ({
          sessionId: allSessions[idx].id,
          matches: preview === incomingTokenPreview,
        })),
      });

      const session = await this.prisma.session.findUnique({
        where: {
          refreshToken,
        },
        include: { adminUser: true },
      });

      // Session kontrolü
      if (!session) {
        this.logger.warn('Session not found by refreshToken', {
          userId: payload.sub,
          tokenLength: refreshToken.length,
          tokenPreview: refreshToken.substring(0, 30) + '...',
          availableSessions: allSessions.length,
        });
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      // User ID kontrolü
      if (session.adminUserId !== payload.sub) {
        this.logger.warn('Session user ID mismatch', {
          sessionUserId: session.adminUserId,
          tokenUserId: payload.sub,
        });
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Expiry kontrolü
      if (session.expiresAt <= new Date()) {
        this.logger.warn('Session expired', {
          sessionId: session.id,
          expiresAt: session.expiresAt.toISOString(),
        });
        // Expired session'ı sil
        await this.prisma.session.deleteMany({
          where: { id: session.id },
        });
        throw new UnauthorizedException('Refresh token expired');
      }

      // Eski session'ı sil (yeni token oluşturulacak)
      // Try-catch ile sarmalıyız çünkü session zaten silinmiş olabilir (race condition)
      try {
        await this.prisma.session.delete({
          where: { id: session.id },
        });
        this.logger.log('Old session deleted during refresh', {
          sessionId: session.id,
        });
      } catch (deleteError: any) {
        // Session zaten silinmiş olabilir, bu normal (race condition)
        // Prisma error code P2025 = Record not found
        if (deleteError.code === 'P2025') {
          this.logger.warn('Session already deleted during refresh (race condition)', {
            sessionId: session.id,
          });
        } else {
          // Başka bir hata, logla ama devam et
          this.logger.error('Error deleting session during refresh', {
            sessionId: session.id,
            error: deleteError.message,
            code: deleteError.code,
          });
        }
      }

      return this.generateTokens(payload.sub, payload.username);
    } catch (error: any) {
      // Eğer zaten UnauthorizedException ise, direkt fırlat
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      
      // Diğer hatalar için logla ve generic mesaj döndür
      this.logger.error('Token refresh failed', {
        error: error.message,
        stack: error.stack,
        name: error.name,
      });
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(refreshToken: string): Promise<void> {
    await this.prisma.session.deleteMany({
      where: { refreshToken },
    });
  }

  async validateToken(token: string): Promise<TokenPayload> {
    const jwtSecret = this.config.get<string>('auth.jwtSecret');

    if (!jwtSecret) {
      throw new UnauthorizedException('JWT secret is not configured');
    }

    try {
      const decoded = verify(token, jwtSecret);
      const payload = decoded as unknown as TokenPayload;

      if (payload.type !== 'access') {
        this.logger.warn('Invalid token type in validateToken', { 
          type: payload.type,
          tokenPreview: token.substring(0, 30) + '...',
        });
        throw new UnauthorizedException('Invalid token type');
      }

      this.logger.debug('Token validated successfully', {
        userId: payload.sub,
        username: payload.username,
      });

      return payload;
    } catch (error: any) {
      this.logger.warn('Token validation failed', {
        error: error.message,
        name: error.name,
        tokenPreview: token.substring(0, 30) + '...',
        tokenLength: token.length,
      });
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  private parseExpiresIn(expiresIn: TokenExpiry): number {
    if (typeof expiresIn === 'number') {
      return expiresIn;
    }

    const match = expiresIn.match(/^(\d+)([smhd])$/);
    if (!match) return 900;

    const value = parseInt(match[1], 10);
    const unit = match[2];

    switch (unit) {
      case 's':
        return value;
      case 'm':
        return value * 60;
      case 'h':
        return value * 3600;
      case 'd':
        return value * 86400;
      default:
        return 900;
    }
  }
}

