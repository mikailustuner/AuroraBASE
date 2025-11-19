import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { MetricsModule } from '../metrics/metrics.module';
import { AuthServiceClient } from './auth-service.client';
import { DatabaseServiceClient } from './database-service.client';
import { StorageServiceClient } from './storage-service.client';
import { RealtimeServiceClient } from './realtime-service.client';
import { FunctionsServiceClient } from './functions-service.client';
import { ServiceHealthService } from './service-health.service';

@Global()
@Module({
  imports: [ConfigModule, ScheduleModule, MetricsModule],
  providers: [
    AuthServiceClient,
    DatabaseServiceClient,
    StorageServiceClient,
    RealtimeServiceClient,
    FunctionsServiceClient,
    ServiceHealthService,
  ],
  exports: [
    AuthServiceClient,
    DatabaseServiceClient,
    StorageServiceClient,
    RealtimeServiceClient,
    FunctionsServiceClient,
    ServiceHealthService,
  ],
})
export class ServicesModule {}

