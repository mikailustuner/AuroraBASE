import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Counter, Histogram, Gauge, Registry, collectDefaultMetrics } from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  private readonly logger = new Logger(MetricsService.name);
  private readonly register: Registry;

  // HTTP Metrics
  public readonly httpRequestDuration: Histogram<string>;
  public readonly httpRequestTotal: Counter<string>;
  public readonly httpRequestErrors: Counter<string>;

  // Service Client Metrics
  public readonly serviceRequestDuration: Histogram<string>;
  public readonly serviceRequestTotal: Counter<string>;
  public readonly serviceRequestErrors: Counter<string>;
  public readonly circuitBreakerState: Gauge<string>;

  // Database Metrics
  public readonly databaseQueryDuration: Histogram<string>;
  public readonly databaseQueryTotal: Counter<string>;
  public readonly databaseConnections: Gauge<string>;

  // Cache Metrics
  public readonly cacheHits: Counter<string>;
  public readonly cacheMisses: Counter<string>;
  public readonly cacheOperations: Counter<string>;

  // Queue Metrics
  public readonly queueJobsTotal: Counter<string>;
  public readonly queueJobsActive: Gauge<string>;
  public readonly queueJobsCompleted: Counter<string>;
  public readonly queueJobsFailed: Counter<string>;
  public readonly queueJobDuration: Histogram<string>;

  // Project Metrics
  public readonly projectsTotal: Gauge<string>;
  public readonly projectsByStatus: Gauge<string>;
  public readonly provisioningOperations: Counter<string>;

  constructor() {
    this.register = new Registry();

    // Collect default metrics (CPU, memory, etc.)
    collectDefaultMetrics({ register: this.register });

    // HTTP Metrics
    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
      registers: [this.register],
    });

    this.httpRequestTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      registers: [this.register],
    });

    this.httpRequestErrors = new Counter({
      name: 'http_request_errors_total',
      help: 'Total number of HTTP request errors',
      labelNames: ['method', 'route', 'error_type'],
      registers: [this.register],
    });

    // Service Client Metrics
    this.serviceRequestDuration = new Histogram({
      name: 'service_request_duration_seconds',
      help: 'Duration of service client requests in seconds',
      labelNames: ['service', 'method', 'status'],
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
      registers: [this.register],
    });

    this.serviceRequestTotal = new Counter({
      name: 'service_requests_total',
      help: 'Total number of service client requests',
      labelNames: ['service', 'method', 'status'],
      registers: [this.register],
    });

    this.serviceRequestErrors = new Counter({
      name: 'service_request_errors_total',
      help: 'Total number of service client request errors',
      labelNames: ['service', 'method', 'error_type'],
      registers: [this.register],
    });

    this.circuitBreakerState = new Gauge({
      name: 'circuit_breaker_state',
      help: 'Circuit breaker state (0=closed, 1=open, 2=half-open)',
      labelNames: ['service'],
      registers: [this.register],
    });

    // Database Metrics
    this.databaseQueryDuration = new Histogram({
      name: 'database_query_duration_seconds',
      help: 'Duration of database queries in seconds',
      labelNames: ['operation', 'table'],
      buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
      registers: [this.register],
    });

    this.databaseQueryTotal = new Counter({
      name: 'database_queries_total',
      help: 'Total number of database queries',
      labelNames: ['operation', 'table', 'status'],
      registers: [this.register],
    });

    this.databaseConnections = new Gauge({
      name: 'database_connections_active',
      help: 'Number of active database connections',
      labelNames: ['database'],
      registers: [this.register],
    });

    // Cache Metrics
    this.cacheHits = new Counter({
      name: 'cache_hits_total',
      help: 'Total number of cache hits',
      labelNames: ['cache_type'],
      registers: [this.register],
    });

    this.cacheMisses = new Counter({
      name: 'cache_misses_total',
      help: 'Total number of cache misses',
      labelNames: ['cache_type'],
      registers: [this.register],
    });

    this.cacheOperations = new Counter({
      name: 'cache_operations_total',
      help: 'Total number of cache operations',
      labelNames: ['operation', 'cache_type'],
      registers: [this.register],
    });

    // Queue Metrics
    this.queueJobsTotal = new Counter({
      name: 'queue_jobs_total',
      help: 'Total number of queue jobs',
      labelNames: ['queue', 'job_type'],
      registers: [this.register],
    });

    this.queueJobsActive = new Gauge({
      name: 'queue_jobs_active',
      help: 'Number of active queue jobs',
      labelNames: ['queue'],
      registers: [this.register],
    });

    this.queueJobsCompleted = new Counter({
      name: 'queue_jobs_completed_total',
      help: 'Total number of completed queue jobs',
      labelNames: ['queue', 'job_type'],
      registers: [this.register],
    });

    this.queueJobsFailed = new Counter({
      name: 'queue_jobs_failed_total',
      help: 'Total number of failed queue jobs',
      labelNames: ['queue', 'job_type'],
      registers: [this.register],
    });

    this.queueJobDuration = new Histogram({
      name: 'queue_job_duration_seconds',
      help: 'Duration of queue job processing in seconds',
      labelNames: ['queue', 'job_type'],
      buckets: [1, 5, 10, 30, 60, 120, 300, 600],
      registers: [this.register],
    });

    // Project Metrics
    this.projectsTotal = new Gauge({
      name: 'projects_total',
      help: 'Total number of projects',
      registers: [this.register],
    });

    this.projectsByStatus = new Gauge({
      name: 'projects_by_status',
      help: 'Number of projects by status',
      labelNames: ['status'],
      registers: [this.register],
    });

    this.provisioningOperations = new Counter({
      name: 'provisioning_operations_total',
      help: 'Total number of provisioning operations',
      labelNames: ['operation', 'status'],
      registers: [this.register],
    });
  }

  async onModuleInit() {
    this.logger.log('Metrics service initialized');
  }

  async getMetrics(): Promise<string> {
    return this.register.metrics();
  }

  getRegister(): Registry {
    return this.register;
  }
}

