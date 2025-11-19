import { Injectable, Logger, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient, CircuitBreaker, CircuitBreakerConfig } from '@aurora/shared';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export abstract class BaseServiceClient {
  protected readonly logger: Logger;
  protected readonly client: HttpClient;
  protected readonly circuitBreaker: CircuitBreaker;

  constructor(
    protected readonly config: ConfigService,
    serviceName: string,
    defaultUrl: string,
    defaultPort: number,
    @Optional() @Inject(MetricsService) protected readonly metrics?: MetricsService,
    options?: {
      timeout?: number;
      circuitBreakerConfig?: Partial<CircuitBreakerConfig>;
    },
  ) {
    this.logger = new Logger(`${serviceName}ServiceClient`);
    
    const serviceUrl = 
      config.get<string>(`services.${serviceName}.url`) ||
      config.get<string>(`${serviceName.toUpperCase()}_SERVICE_URL`) ||
      defaultUrl;

    this.client = new HttpClient({
      baseURL: serviceUrl,
      timeout: options?.timeout || 30000,
      retries: 3,
      retryDelay: 1000,
    });

    this.circuitBreaker = new CircuitBreaker(serviceName, {
      failureThreshold: 5,
      successThreshold: 2,
      timeout: 60000, // 1 minute
      resetTimeout: 300000, // 5 minutes
      ...options?.circuitBreakerConfig,
    });
  }

  protected async executeWithCircuitBreaker<T>(
    method: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    const serviceName = this.circuitBreaker.getStats().name;
    const startTime = Date.now();
    const timer = this.metrics?.serviceRequestDuration.startTimer({
      service: serviceName,
      method,
    });

    // Update circuit breaker state metric
    const state = this.circuitBreaker.getState();
    const stateValue = state === 'CLOSED' ? 0 : state === 'OPEN' ? 1 : 2;
    this.metrics?.circuitBreakerState.set({ service: serviceName }, stateValue);

    try {
      const result = await this.circuitBreaker.execute(fn);
      const duration = (Date.now() - startTime) / 1000;

      timer?.({ status: 'success' });
      this.metrics?.serviceRequestTotal.inc({
        service: serviceName,
        method,
        status: 'success',
      });

      return result;
    } catch (error: any) {
      const duration = (Date.now() - startTime) / 1000;

      timer?.({ status: 'error' });
      this.metrics?.serviceRequestTotal.inc({
        service: serviceName,
        method,
        status: 'error',
      });

      this.metrics?.serviceRequestErrors.inc({
        service: serviceName,
        method,
        error_type: error.response?.status >= 500 ? 'server_error' : 'client_error',
      });

      throw error;
    }
  }

  getCircuitBreakerState() {
    return this.circuitBreaker.getStats();
  }
}

