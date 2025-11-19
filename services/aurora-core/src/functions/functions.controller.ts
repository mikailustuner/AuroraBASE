import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';

@Controller('functions')
@UseGuards(AuthGuard)
export class FunctionsController {
  @Get()
  async list() {
    // Return empty array for now - this would list edge functions
    return [];
  }
}

