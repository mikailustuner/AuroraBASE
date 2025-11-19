import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { AuthUsersService } from './auth-users.service';
import { CreateAuthUserDto } from './dto/create-auth-user.dto';
import { UpdateAuthUserDto } from './dto/update-auth-user.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('projects/:projectId/auth/users')
@UseGuards(AuthGuard)
export class AuthUsersController {
  constructor(private readonly authUsersService: AuthUsersService) {}

  @Get()
  async listUsers(@Param('projectId') projectId: string) {
    return this.authUsersService.listUsers(projectId);
  }

  @Get(':userId')
  async getUser(@Param('projectId') projectId: string, @Param('userId') userId: string) {
    return this.authUsersService.getUser(projectId, userId);
  }

  @Post()
  async createUser(@Param('projectId') projectId: string, @Body() dto: CreateAuthUserDto) {
    return this.authUsersService.createUser(projectId, dto);
  }

  @Patch(':userId')
  async updateUser(
    @Param('projectId') projectId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateAuthUserDto,
  ) {
    return this.authUsersService.updateUser(projectId, userId, dto);
  }

  @Delete(':userId')
  async deleteUser(@Param('projectId') projectId: string, @Param('userId') userId: string) {
    return this.authUsersService.deleteUser(projectId, userId);
  }
}

