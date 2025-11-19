import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(private readonly authService: AuthService) {}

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
      const payload = await this.authService.validateToken(token);
      request.user = payload;
      this.logger.debug('AuthGuard: Token validated', {
        path: request.path,
        userId: payload.sub,
      });
      return true;
    } catch (error: any) {
      this.logger.warn('Token validation failed in AuthGuard', {
        path: request.path,
        method: request.method,
        error: error.message,
        tokenPreview: token.substring(0, 30) + '...',
        tokenLength: token.length,
      });
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}

