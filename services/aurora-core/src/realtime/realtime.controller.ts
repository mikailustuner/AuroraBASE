import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';

@Controller('realtime')
@UseGuards(AuthGuard)
export class RealtimeController {
  @Get('channels')
  async listChannels() {
    // Return empty array for now - this would list realtime channels
    return [];
  }
}

