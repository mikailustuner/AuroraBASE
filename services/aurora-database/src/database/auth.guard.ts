import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient } from '@aurora/shared';
import { verifyToken } from '@aurora/shared';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly authServiceClient: HttpClient;

  constructor(private readonly config: ConfigService) {
    const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://aurora-auth:4601';
    this.authServiceClient = new HttpClient({
      baseURL: authServiceUrl,
      timeout: 5000,
    });
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);

    try {
      const jwtSecret = process.env.JWT_SECRET || 'change-me-jwt-secret';
      const payload = verifyToken(token, jwtSecret);
      request.user = payload;
      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}

