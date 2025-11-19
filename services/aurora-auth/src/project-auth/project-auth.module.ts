import { Module } from '@nestjs/common';
import { AuthUsersService } from './auth-users.service';
import { AuthUsersController } from './auth-users.controller';
import { AuthProvidersService } from './auth-providers.service';
import { AuthProvidersController } from './auth-providers.controller';
import { RLSPoliciesService } from './rls-policies.service';
import { RLSPoliciesController } from './rls-policies.controller';
import { ProjectDatabaseService } from './project-database.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CacheModule } from '../common/cache/cache.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, CacheModule, AuthModule],
  controllers: [AuthUsersController, AuthProvidersController, RLSPoliciesController],
  providers: [
    ProjectDatabaseService,
    AuthUsersService,
    AuthProvidersService,
    RLSPoliciesService,
  ],
  exports: [ProjectDatabaseService],
})
export class ProjectAuthModule {}

