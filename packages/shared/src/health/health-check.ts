import { ServiceHealth } from '../types';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy' | 'degraded';
  checks: Record<string, boolean>;
  timestamp: Date;
}

export class HealthChecker {
  private checks = new Map<string, () => Promise<boolean>>();

  register(name: string, check: () => Promise<boolean>): void {
    this.checks.set(name, check);
  }

  async check(): Promise<HealthCheckResult> {
    const results: Record<string, boolean> = {};
    const checkPromises = Array.from(this.checks.entries()).map(async ([name, check]) => {
      try {
        const result = await Promise.race([
          check(),
          new Promise<boolean>((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 5000)
          ),
        ]);
        results[name] = result;
        return result;
      } catch (error) {
        results[name] = false;
        return false;
      }
    });

    await Promise.all(checkPromises);

    const allHealthy = Object.values(results).every((r) => r === true);
    const someHealthy = Object.values(results).some((r) => r === true);

    let status: 'healthy' | 'unhealthy' | 'degraded';
    if (allHealthy) {
      status = 'healthy';
    } else if (someHealthy) {
      status = 'degraded';
    } else {
      status = 'unhealthy';
    }

    return {
      status,
      checks: results,
      timestamp: new Date(),
    };
  }

  toServiceHealth(serviceName: string, result: HealthCheckResult): ServiceHealth {
    return {
      status: result.status,
      service: serviceName,
      timestamp: result.timestamp,
      details: result.checks,
    };
  }
}

