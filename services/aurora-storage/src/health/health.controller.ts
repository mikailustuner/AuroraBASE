import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { StorageService } from '../storage/storage.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly storageService: StorageService,
  ) {}

  @Get()
  @HealthCheck()
  readiness() {
    return this.health.check([
      async () => {
        // Check MinIO connection by trying to list buckets
        try {
          await this.storageService.listAllBuckets();
          return { minio: { status: 'up' } };
        } catch (error: any) {
          return { minio: { status: 'down', message: error.message } };
        }
      },
    ]);
  }

  @Get('liveness')
  liveness() {
    return { status: 'ok' };
  }
}

