import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CacheModule } from '../common/cache/cache.module';
import { HealthController } from './health.controller';

@Module({
  imports: [TerminusModule, PrismaModule, CacheModule],
  controllers: [HealthController],
})
export class HealthModule {}

