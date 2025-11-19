import { Module } from '@nestjs/common';
import { ProvidersModule } from '../providers/providers.module';
import { QueueModule } from '../common/queue/queue.module';
import { PrismaModule } from '../common/prisma/prisma.module';
import { MetricsModule } from '../common/metrics/metrics.module';
import { ProvisioningService } from './provisioning.service';
import { ProvisioningProcessor } from './provisioning.processor';

@Module({
  imports: [ProvidersModule, QueueModule, PrismaModule, MetricsModule],
  providers: [ProvisioningService, ProvisioningProcessor],
  exports: [ProvisioningService],
})
export class ProvisioningModule {}