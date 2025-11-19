import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuthServiceClient } from '../common/services/auth-service.client';
import { sign, SignOptions } from 'jsonwebtoken';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    username: string;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly authServiceClient: AuthServiceClient,
  ) {}

  async login(username: string, password: string): Promise<LoginResponse> {
    const response = await this.authServiceClient.login(username, password);
    return (response as any).data as LoginResponse;
  }

  async verify2FA(username: string, code: string): Promise<LoginResponse> {
    const response = await this.authServiceClient.verify2FA(username, code);
    return (response as any).data as LoginResponse;
  }

  async refreshToken(refreshToken: string): Promise<LoginResponse> {
    const response = await this.authServiceClient.refreshToken(refreshToken);
    return (response as any).data as LoginResponse;
  }

  async logout(refreshToken: string): Promise<void> {
    await this.authServiceClient.logout(refreshToken);
  }

  async setup2FA(token: string): Promise<{ secret: string; qrCode: string }> {
    const response = await this.authServiceClient.setup2FA(token);
    return (response as any).data as { secret: string; qrCode: string };
  }

  async enable2FA(token: string, code: string): Promise<void> {
    await this.authServiceClient.enable2FA(token, code);
  }

  async issueProjectToken(projectId: string, subject: string, role: string) {
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    const payload = {
      role,
      sub: subject,
      aud: project.slug,
      iss: this.config.get('controlPlaneDomain'),
    };
    const options: SignOptions = { expiresIn: '1h' };
    return sign(payload, project.jwtSecret, options);
  }
}
