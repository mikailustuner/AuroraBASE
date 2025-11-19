import { Module } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { ProjectsController } from './projects.controller';
import { ProvisioningModule } from '../provisioning/provisioning.module';
import { TenancyModule } from '../tenancy/tenancy.module';
import { KeysModule } from '../keys/keys.module';
import { ProjectConfigService } from './project-config.service';
import { ProjectDatabaseService } from './project-database.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { ProvidersModule } from '../providers/providers.module';

@Module({
  imports: [ProvisioningModule, TenancyModule, KeysModule, PrismaModule, AuthModule, ProvidersModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectConfigService,
    ProjectDatabaseService,
  ],
  exports: [ProjectsService, ProjectConfigService, ProjectDatabaseService],
})
export class ProjectsModule {}