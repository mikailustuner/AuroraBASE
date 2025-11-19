import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const { method, route } = request;
    const routePath = route?.path || request.url;

    const startTime = Date.now();
    const timer = this.metrics.httpRequestDuration.startTimer({
      method,
      route: routePath,
    });

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = (Date.now() - startTime) / 1000;
          timer({ status_code: response.statusCode.toString() });

          this.metrics.httpRequestTotal.inc({
            method,
            route: routePath,
            status_code: response.statusCode.toString(),
          });

          if (response.statusCode >= 400) {
            this.metrics.httpRequestErrors.inc({
              method,
              route: routePath,
              error_type: response.statusCode >= 500 ? 'server_error' : 'client_error',
            });
          }
        },
        error: (error) => {
          timer({ status_code: (error.status || 500).toString() });

          this.metrics.httpRequestTotal.inc({
            method,
            route: routePath,
            status_code: (error.status || 500).toString(),
          });

          this.metrics.httpRequestErrors.inc({
            method,
            route: routePath,
            error_type: error.status >= 500 ? 'server_error' : 'client_error',
          });
        },
      }),
      catchError((error) => {
        timer({ status_code: (error.status || 500).toString() });
        throw error;
      }),
    );
  }
}

