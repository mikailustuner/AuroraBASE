import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

@Controller('auth/providers')
@UseGuards(AuthGuard)
export class AuthProvidersController {
  @Get()
  async list() {
    // Return empty array for now - this would list OAuth providers
    return [];
  }
}

