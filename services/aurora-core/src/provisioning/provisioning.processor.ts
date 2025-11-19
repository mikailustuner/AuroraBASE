import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Job, Worker, ConnectionOptions } from 'bullmq';
import { randomUUID } from 'crypto';
import { readFileSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';
import { QueueService, ProvisioningJobData, DestroyJobData } from '../common/queue/queue.service';
import { KubernetesProvider } from '../providers/kubernetes.provider';
import { HelmProvider } from '../providers/helm.provider';
import { VaultProvider } from '../providers/vault.provider';
import { MinioProvider } from '../providers/minio.provider';
import { PostgresProvider } from '../providers/postgres.provider';
import { PrismaService } from '../common/prisma/prisma.service';
import { MetricsService } from '../common/metrics/metrics.service';

@Injectable()
export class ProvisioningProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ProvisioningProcessor.name);
  private readonly namespacePrefix: string;
  private provisioningWorker!: Worker<ProvisioningJobData>;
  private destroyWorker!: Worker<DestroyJobData>;

  constructor(
    private readonly queue: QueueService,
    private readonly kube: KubernetesProvider,
    private readonly helm: HelmProvider,
    private readonly vault: VaultProvider,
    private readonly minio: MinioProvider,
    private readonly postgres: PostgresProvider,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Optional() @Inject(MetricsService) private readonly metrics?: MetricsService,
  ) {
    this.namespacePrefix = config.get<string>('kubernetes.namespacePrefix') ?? 'aurora';
  }

  async onModuleInit() {
    const connection = this.queue.getConnection();

    // Setup provisioning worker
    this.provisioningWorker = new Worker<ProvisioningJobData>(
      'provisioning',
      async (job: Job<ProvisioningJobData>) => {
        return this.processProvisioning(job);
      },
      {
        connection: connection as unknown as ConnectionOptions,
        concurrency: 2,
      },
    );

    this.provisioningWorker.on('active', (job) => {
      this.metrics?.queueJobsActive.inc({ queue: 'provisioning' });
    });

    this.provisioningWorker.on('completed', (job) => {
      this.logger.log(`Provisioning job ${job.id} completed for project ${job.data.projectSlug}`);
      this.metrics?.queueJobsActive.dec({ queue: 'provisioning' });
      this.metrics?.queueJobsCompleted.inc({ queue: 'provisioning', job_type: 'provision' });
      this.metrics?.provisioningOperations.inc({ operation: 'provision', status: 'success' });
    });

    this.provisioningWorker.on('failed', (job, err) => {
      this.logger.error(`Provisioning job ${job?.id} failed for project ${job?.data.projectSlug}`, err);
      this.metrics?.queueJobsActive.dec({ queue: 'provisioning' });
      this.metrics?.queueJobsFailed.inc({ queue: 'provisioning', job_type: 'provision' });
      this.metrics?.provisioningOperations.inc({ operation: 'provision', status: 'failed' });
    });

    // Setup destroy worker
    this.destroyWorker = new Worker<DestroyJobData>(
      'destroy',
      async (job: Job<DestroyJobData>) => {
        return this.processDestroy(job);
      },
      {
        connection: connection as unknown as ConnectionOptions,
        concurrency: 2,
      },
    );

    this.destroyWorker.on('active', (job) => {
      this.metrics?.queueJobsActive.inc({ queue: 'destroy' });
    });

    this.destroyWorker.on('completed', (job) => {
      this.logger.log(`Destroy job ${job.id} completed for project ${job.data.projectSlug}`);
      this.metrics?.queueJobsActive.dec({ queue: 'destroy' });
      this.metrics?.queueJobsCompleted.inc({ queue: 'destroy', job_type: 'destroy' });
      this.metrics?.provisioningOperations.inc({ operation: 'destroy', status: 'success' });
    });

    this.destroyWorker.on('failed', (job, err) => {
      this.logger.error(`Destroy job ${job?.id} failed for project ${job?.data.projectSlug}`, err);
      this.metrics?.queueJobsActive.dec({ queue: 'destroy' });
      this.metrics?.queueJobsFailed.inc({ queue: 'destroy', job_type: 'destroy' });
      this.metrics?.provisioningOperations.inc({ operation: 'destroy', status: 'failed' });
    });

    this.logger.log('Provisioning processors started');
  }

  async onModuleDestroy() {
    await this.provisioningWorker.close();
    await this.destroyWorker.close();
  }

  private async processProvisioning(job: Job<ProvisioningJobData>) {
    const { projectId, projectSlug } = job.data;
    this.logger.log(`Processing provisioning for project ${projectSlug}`);
    const startTime = Date.now();
    const timer = this.metrics?.queueJobDuration.startTimer({ queue: 'provisioning', job_type: 'provision' });

    try {
      // Update project status
      await this.prisma.project.update({
        where: { id: projectId },
        data: { status: 'provisioning' },
      });

      await this.applyProjectResources(projectId, projectSlug);

      // Update project status to ready
      await this.prisma.project.update({
        where: { id: projectId },
        data: { status: 'ready' },
      });

      this.logger.log(`Successfully provisioned project ${projectSlug}`);
      timer?.();
    } catch (error) {
      this.logger.error(`Failed to provision project ${projectSlug}`, error);
      timer?.();
      
      // Update project status to error
      await this.prisma.project.update({
        where: { id: projectId },
        data: { status: 'error' },
      }).catch((err: unknown) => {
        this.logger.error(`Failed to update project status to error`, err);
      });

      throw error;
    }
  }

  private async processDestroy(job: Job<DestroyJobData>) {
    const { projectSlug } = job.data;
    this.logger.log(`Processing destroy for project ${projectSlug}`);
    const timer = this.metrics?.queueJobDuration.startTimer({ queue: 'destroy', job_type: 'destroy' });

    try {
      const namespace = this.namespace(projectSlug);
      await this.kube.deleteNamespace(namespace).catch((err: unknown) => {
        this.logger.error(`Failed to delete namespace ${namespace}`, err);
      });
      timer?.();
    } catch (error) {
      timer?.();
      throw error;
    }
  }

  private namespace(projectSlugOrId: string) {
    return `${this.namespacePrefix}-${projectSlugOrId}`;
  }

  private async applyProjectResources(projectId: string, projectSlug: string) {
    const namespace = this.namespace(projectSlug);
    const db = await this.postgres.provisionProjectDatabase(projectSlug);
    const bucket = `aurora-${projectSlug}`;
    const secret = randomUUID().replace(/-/g, '');

    await this.kube.ensureNamespace(namespace);
    await this.minio.configureProjectBucket(bucket, projectId);
    await this.vault.writeSecret(`projects/${projectId}`, { service_key: secret });

    // Initialize project database with auth and realtime schemas
    await this.initializeProjectDatabase(db);

    await this.kube.applyConfigMap(namespace, 'aurora-config', {
      PROJECT_ID: projectId,
      PROJECT_SLUG: projectSlug,
      DATABASE_NAME: db.name,
      DATABASE_HOST: db.host,
      DATABASE_PORT: db.port.toString(),
      DATABASE_USER: db.user,
      STORAGE_BUCKET: bucket,
    });

    await this.kube.applySecret(namespace, 'aurora-secrets', {
      service_key: secret,
      database_password: db.password,
    });

    await this.helm.installOrUpgrade(
      `aurora-mesh-${projectSlug}`,
      './infra/helm/aurora-mesh',
      namespace,
      {
        project: {
          id: projectId,
          slug: projectSlug,
          bucket,
          database: db.name,
          databaseHost: db.host,
          databasePort: db.port,
          databaseUser: db.user,
        },
      },
    );

    this.logger.log(`Provisioned project ${projectSlug}`);
  }

  private async initializeProjectDatabase(db: {
    name: string;
    user: string;
    password: string;
    host: string;
    port: number;
  }) {
    this.logger.log(`Initializing database schema for ${db.name}`);

    const connectionString = `postgresql://${db.user}:${encodeURIComponent(db.password)}@${db.host}:${db.port}/${db.name}`;
    const pool = new Pool({ connectionString });

    try {
      // Read and execute schema initialization SQL
      // Path is relative to project root
      const schemaSql = readFileSync(
        join(process.cwd(), 'infra/postgres/init/03-project-auth-schema.sql'),
        'utf-8',
      );

      const client = await pool.connect();
      try {
        await client.query(schemaSql);
        this.logger.log(`Database schema initialized for ${db.name}`);
      } finally {
        client.release();
      }
    } catch (error) {
      this.logger.error(`Failed to initialize database schema for ${db.name}`, error);
      throw error;
    } finally {
      await pool.end();
    }
  }
}

