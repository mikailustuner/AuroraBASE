import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { PrismaService } from '../common/prisma/prisma.service';

@Controller('auth/users')
@UseGuards(AuthGuard)
export class AuthUsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list() {
    // Return empty array for now - this would list auth users from projects
    return [];
  }
}

