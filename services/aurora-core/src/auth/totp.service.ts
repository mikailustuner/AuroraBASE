import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';

@Injectable()
export class TotpService {
  private readonly logger = new Logger(TotpService.name);
  private readonly issuer: string;

  constructor(private readonly config: ConfigService) {
    this.issuer = config.get<string>('controlPlaneDomain') || 'Aurora Console';
  }

  generateSecret(username: string): { secret: string; otpauthUrl: string } {
    const secret = speakeasy.generateSecret({
      name: `${this.issuer} (${username})`,
      issuer: this.issuer,
      length: 32,
    });

    return {
      secret: secret.base32!,
      otpauthUrl: secret.otpauth_url!,
    };
  }

  async generateQRCode(otpauthUrl: string): Promise<string> {
    try {
      return await QRCode.toDataURL(otpauthUrl);
    } catch (error) {
      this.logger.error('Failed to generate QR code', error);
      throw new Error('Failed to generate QR code');
    }
  }

  verifyToken(secret: string, token: string): boolean {
    try {
      return speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token,
        window: 2, // Allow 2 time steps (60 seconds) before/after
      });
    } catch (error) {
      this.logger.error('Failed to verify TOTP token', error);
      return false;
    }
  }
}

