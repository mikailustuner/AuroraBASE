import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyToken } from '@aurora/shared';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      this.logger.warn('Missing or invalid authorization header', {
        path: request.path,
        method: request.method,
        hasHeader: !!authHeader,
      });
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);

    try {
      const jwtSecret = this.config.get<string>('auth.jwtSecret') || 'change-me-jwt-secret';
      this.logger.debug('AuthGuard: Attempting token validation', {
        path: request.path,
        jwtSecretLength: jwtSecret.length,
        jwtSecretPreview: jwtSecret.substring(0, 10) + '...',
        tokenLength: token.length,
        tokenPreview: token.substring(0, 30) + '...',
      });
      const payload = verifyToken(token, jwtSecret);
      request.user = payload;
      this.logger.debug('AuthGuard: Token validated', {
        path: request.path,
        userId: payload.sub,
        username: payload.username,
      });
      return true;
    } catch (error: any) {
      const jwtSecret = this.config.get<string>('auth.jwtSecret') || 'change-me-jwt-secret';
      this.logger.warn('Token validation failed in AuthGuard', {
        path: request.path,
        method: request.method,
        error: error.message,
        errorName: error.name,
        tokenPreview: token.substring(0, 30) + '...',
        tokenLength: token.length,
        jwtSecretLength: jwtSecret.length,
        jwtSecretPreview: jwtSecret.substring(0, 10) + '...',
      });
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
