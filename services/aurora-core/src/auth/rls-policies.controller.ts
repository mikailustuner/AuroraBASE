import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

@Controller('auth/policies')
@UseGuards(AuthGuard)
export class RLSPoliciesController {
  @Get()
  async list() {
    // Return empty array for now - this would list RLS policies
    return [];
  }
}

