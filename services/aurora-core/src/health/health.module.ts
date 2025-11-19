import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CacheModule } from '../common/cache/cache.module';
import { ServicesModule } from '../common/services/services.module';
import { MetricsModule } from '../common/metrics/metrics.module';
import { HealthController } from './health.controller';
import { MetricsController } from '../common/metrics/metrics.controller';

@Module({
  imports: [TerminusModule, PrismaModule, CacheModule, ServicesModule, MetricsModule],
  controllers: [HealthController, MetricsController],
})
export class HealthModule {}