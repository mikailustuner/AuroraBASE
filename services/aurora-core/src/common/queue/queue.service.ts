import { Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, QueueOptions, Worker, WorkerOptions, ConnectionOptions, Job } from 'bullmq';
import Redis from 'ioredis';
import { MetricsService } from '../metrics/metrics.service';

export interface ProvisioningJobData {
  projectId: string;
  projectSlug: string;
}

export interface DestroyJobData {
  projectSlug: string;
}

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly connection: Redis;
  
  public readonly provisioningQueue: Queue<ProvisioningJobData>;
  public readonly destroyQueue: Queue<DestroyJobData>;

  constructor(
    private readonly config: ConfigService,
    @Optional() @Inject(MetricsService) private readonly metrics?: MetricsService,
  ) {
    const redisUrl = config.get<string>('redis.url') || 'redis://localhost:6379/0';
    this.connection = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
    });

    const queueOptions: QueueOptions = {
      connection: this.connection as unknown as ConnectionOptions,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 100, // Keep max 100 completed jobs
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
        },
      },
    };

    this.provisioningQueue = new Queue<ProvisioningJobData>('provisioning', queueOptions);
    this.destroyQueue = new Queue<DestroyJobData>('destroy', queueOptions);
  }

  async onModuleInit() {
    this.logger.log('Queue service initialized');
  }

  async onModuleDestroy() {
    await this.provisioningQueue.close();
    await this.destroyQueue.close();
    await this.connection.quit();
  }

  async addProvisioningJob(data: ProvisioningJobData) {
    const job = await this.provisioningQueue.add('provision', data);
    this.metrics?.queueJobsTotal.inc({ queue: 'provisioning', job_type: 'provision' });
    return job;
  }

  async addDestroyJob(data: DestroyJobData) {
    const job = await this.destroyQueue.add('destroy', data);
    this.metrics?.queueJobsTotal.inc({ queue: 'destroy', job_type: 'destroy' });
    return job;
  }

  getConnection(): Redis {
    return this.connection;
  }
}

