import { Controller, Post, Get, Body, UseGuards, Request, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService, LoginResponse } from './auth.service';
import { LoginDto, Verify2FADto, RefreshTokenDto, Enable2FADto } from './dto/login.dto';
import { AuthGuard } from './auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto.username, dto.password);
  }

  @Post('verify-2fa')
  @HttpCode(HttpStatus.OK)
  async verify2FA(@Body() dto: Verify2FADto): Promise<LoginResponse> {
    return this.authService.verify2FA(dto.username, dto.code);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto): Promise<LoginResponse> {
    return this.authService.refreshToken(dto.refreshToken);
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(@Body() dto: RefreshTokenDto): Promise<{ message: string }> {
    await this.authService.logout(dto.refreshToken);
    return { message: 'Logged out successfully' };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  async getMe(@Request() req: any): Promise<{ id: string; username: string }> {
    const payload = req.user;
    return {
      id: payload.sub,
      username: payload.username,
    };
  }

  @Post('setup-2fa')
  @UseGuards(AuthGuard)
  async setup2FA(@Request() req: any): Promise<{ secret: string; qrCode: string }> {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      throw new Error('Token required');
    }
    return this.authService.setup2FA(token);
  }

  @Post('enable-2fa')
  @UseGuards(AuthGuard)
  async enable2FA(@Request() req: any, @Body() dto: Enable2FADto): Promise<{ message: string }> {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      throw new Error('Token required');
    }
    await this.authService.enable2FA(token, dto.code);
    return { message: '2FA enabled successfully' };
  }
}

