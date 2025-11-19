import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import { PrismaService } from '../common/prisma/prisma.service';
import { CacheService } from '../common/cache/cache.service';
import { ServiceHealthService } from '../common/services/service-health.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly serviceHealth: ServiceHealthService,
  ) {}

  @Get()
  @HealthCheck()
  readiness() {
    return this.health.check([
      async () => {
        await this.prisma.$queryRaw`SELECT 1`;
        return { database: { status: 'up' } };
      },
      async () => {
        try {
          const client = this.cache.getClient();
          await client.ping();
          return { redis: { status: 'up' } };
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Unknown error';
          return { redis: { status: 'down', message } };
        }
      },
    ]);
  }

  @Get('liveness')
  liveness() {
    return { status: 'ok' };
  }

  @Get('services')
  async services() {
    return {
      services: this.serviceHealth.getAllHealthStatuses(),
    };
  }
}