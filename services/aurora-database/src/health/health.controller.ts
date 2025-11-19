import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthCheckService) {}

  @Get()
  @HealthCheck()
  readiness() {
    return this.health.check([]);
  }

  @Get('liveness')
  liveness() {
    return { status: 'ok' };
  }
}

