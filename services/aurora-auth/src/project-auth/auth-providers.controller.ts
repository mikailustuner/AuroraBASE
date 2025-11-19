import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { AuthProvidersService } from './auth-providers.service';
import { CreateAuthProviderDto } from './dto/create-auth-provider.dto';
import { UpdateAuthProviderDto } from './dto/update-auth-provider.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('projects/:projectId/auth/providers')
@UseGuards(AuthGuard)
export class AuthProvidersController {
  constructor(private readonly authProvidersService: AuthProvidersService) {}

  @Get()
  async listProviders(@Param('projectId') projectId: string) {
    return this.authProvidersService.listProviders(projectId);
  }

  @Get(':providerId')
  async getProvider(@Param('projectId') projectId: string, @Param('providerId') providerId: string) {
    return this.authProvidersService.getProvider(projectId, providerId);
  }

  @Post()
  async createProvider(@Param('projectId') projectId: string, @Body() dto: CreateAuthProviderDto) {
    return this.authProvidersService.createProvider(projectId, dto);
  }

  @Patch(':providerId')
  async updateProvider(
    @Param('projectId') projectId: string,
    @Param('providerId') providerId: string,
    @Body() dto: UpdateAuthProviderDto,
  ) {
    return this.authProvidersService.updateProvider(projectId, providerId, dto);
  }

  @Delete(':providerId')
  async deleteProvider(
    @Param('projectId') projectId: string,
    @Param('providerId') providerId: string,
  ) {
    return this.authProvidersService.deleteProvider(projectId, providerId);
  }
}

