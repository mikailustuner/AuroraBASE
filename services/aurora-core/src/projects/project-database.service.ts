import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Pool, PoolClient } from 'pg';

@Injectable()
export class ProjectDatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(ProjectDatabaseService.name);
  private readonly pools = new Map<string, Pool>();

  constructor(private readonly prisma: PrismaService) {}

  async onModuleDestroy() {
    // Close all pools
    for (const [projectId, pool] of this.pools.entries()) {
      try {
        await pool.end();
        this.logger.log(`Closed database pool for project ${projectId}`);
      } catch (error) {
        this.logger.error(`Error closing pool for project ${projectId}`, error);
      }
    }
    this.pools.clear();
  }

  async getProjectPool(projectId: string): Promise<Pool> {
    // Check if pool already exists
    if (this.pools.has(projectId)) {
      return this.pools.get(projectId)!;
    }

    // Get project database credentials
    const dbInstance = await this.prisma.databaseInstance.findFirst({
      where: { projectId },
    });

    if (!dbInstance) {
      throw new Error(`Database instance not found for project ${projectId}`);
    }

    // Build connection string
    const connectionString = `postgresql://${dbInstance.user}:${encodeURIComponent(dbInstance.password)}@${dbInstance.host}:${dbInstance.port}/${dbInstance.name}`;

    // Create new pool
    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    pool.on('error', (err) => {
      this.logger.error(`Database pool error for project ${projectId}`, err);
    });

    // Test connection
    try {
      const client = await pool.connect();
      await client.query('SELECT 1');
      client.release();
      this.logger.log(`Created database pool for project ${projectId}`);
    } catch (error) {
      this.logger.error(`Failed to connect to project database ${projectId}`, error);
      await pool.end();
      throw error;
    }

    this.pools.set(projectId, pool);
    return pool;
  }

  async executeQuery<T = any>(projectId: string, query: string, params?: any[]): Promise<T[]> {
    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const result = await client.query(query, params);
      return result.rows as T[];
    } finally {
      client.release();
    }
  }

  async executeTransaction<T>(
    projectId: string,
    callback: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

