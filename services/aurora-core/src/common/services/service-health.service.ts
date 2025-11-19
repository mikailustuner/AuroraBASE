import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry, Cron } from '@nestjs/schedule';
import { HttpClient } from '@aurora/shared';
import { AuthServiceClient } from './auth-service.client';
import { DatabaseServiceClient } from './database-service.client';
import { StorageServiceClient } from './storage-service.client';
import { RealtimeServiceClient } from './realtime-service.client';
import { FunctionsServiceClient } from './functions-service.client';

export interface ServiceHealthStatus {
  service: string;
  status: 'healthy' | 'unhealthy' | 'degraded';
  lastCheck: Date;
  responseTime?: number;
  error?: string;
}

@Injectable()
export class ServiceHealthService implements OnModuleInit {
  private readonly logger = new Logger(ServiceHealthService.name);
  private healthStatuses: Map<string, ServiceHealthStatus> = new Map();

  constructor(
    private readonly config: ConfigService,
    private readonly authClient: AuthServiceClient,
    private readonly databaseClient: DatabaseServiceClient,
    private readonly storageClient: StorageServiceClient,
    private readonly realtimeClient: RealtimeServiceClient,
    private readonly functionsClient: FunctionsServiceClient,
  ) {}

  async onModuleInit() {
    // Initial health check
    await this.checkAllServices();
  }

  @Cron('*/30 * * * * *')
  async handleCron() {
    await this.checkAllServices();
  }

  async checkAllServices(): Promise<void> {
    const services = [
      { name: 'auth', client: this.authClient },
      { name: 'database', client: this.databaseClient },
      { name: 'storage', client: this.storageClient },
      { name: 'realtime', client: this.realtimeClient },
      { name: 'functions', client: this.functionsClient },
    ];

    await Promise.all(
      services.map((service) => this.checkServiceHealth(service.name, service.client)),
    );
  }

  private async checkServiceHealth(serviceName: string, client: any): Promise<void> {
    const startTime = Date.now();
    try {
      // Try to make a lightweight request to the service
      // For now, we'll use a simple HTTP check
      const serviceUrl = this.getServiceUrl(serviceName);
      const httpClient = new HttpClient({
        baseURL: serviceUrl,
        timeout: 5000,
      });

      const response = await httpClient.get('/health/liveness');
      const responseTime = Date.now() - startTime;

      this.healthStatuses.set(serviceName, {
        service: serviceName,
        status: response.success ? 'healthy' : 'degraded',
        lastCheck: new Date(),
        responseTime,
      });
    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      this.healthStatuses.set(serviceName, {
        service: serviceName,
        status: 'unhealthy',
        lastCheck: new Date(),
        responseTime,
        error: error.message || 'Unknown error',
      });

      this.logger.warn(`Service ${serviceName} is unhealthy: ${error.message}`);
    }
  }

  private getServiceUrl(serviceName: string): string {
    const envVar = `${serviceName.toUpperCase()}_SERVICE_URL`;
    return (
      this.config.get<string>(`services.${serviceName}.url`) ||
      this.config.get<string>(envVar) ||
      `http://aurora-${serviceName}:${this.getDefaultPort(serviceName)}`
    );
  }

  private getDefaultPort(serviceName: string): number {
    const ports: Record<string, number> = {
      auth: 4601,
      database: 4602,
      storage: 4603,
      realtime: 4604,
      functions: 4605,
    };
    return ports[serviceName] || 4600;
  }

  getHealthStatus(serviceName?: string): ServiceHealthStatus | Map<string, ServiceHealthStatus> {
    if (serviceName) {
      return this.healthStatuses.get(serviceName) || {
        service: serviceName,
        status: 'unhealthy',
        lastCheck: new Date(),
      };
    }
    return new Map(this.healthStatuses);
  }

  getAllHealthStatuses(): ServiceHealthStatus[] {
    return Array.from(this.healthStatuses.values());
  }
}

