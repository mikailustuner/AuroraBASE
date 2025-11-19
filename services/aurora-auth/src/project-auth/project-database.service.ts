import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient, DatabaseInstance, PoolManager, DatabaseConfig } from '@aurora/shared';

@Injectable()
export class ProjectDatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(ProjectDatabaseService.name);
  private readonly poolManager = new PoolManager();
  private readonly controlPlaneClient: HttpClient;

  constructor(private readonly config: ConfigService) {
    const controlPlaneUrl = config.get<string>('controlPlane.url') || 'http://aurora-control-plane:4600';
    this.controlPlaneClient = new HttpClient({
      baseURL: controlPlaneUrl,
      timeout: 10000,
    });
  }

  async onModuleDestroy() {
    await this.poolManager.closeAll();
  }

  async getProjectDatabase(projectId: string): Promise<DatabaseInstance> {
    const response = await this.controlPlaneClient.get<DatabaseInstance>(`/projects/${projectId}/database`);
    
    if (!response.success || !response.data) {
      throw new Error(`Failed to get database for project ${projectId}`);
    }

    return response.data;
  }

  async getProjectPool(projectId: string) {
    const dbInstance = await this.getProjectDatabase(projectId);
    
    const poolKey = `project:${projectId}`;
    if (this.poolManager.hasPool(poolKey)) {
      return this.poolManager.getPool(poolKey, {
        host: dbInstance.host,
        port: dbInstance.port,
        database: dbInstance.name,
        user: dbInstance.user,
        password: dbInstance.password,
      });
    }

    const config: DatabaseConfig = {
      host: dbInstance.host,
      port: dbInstance.port,
      database: dbInstance.name,
      user: dbInstance.user,
      password: dbInstance.password,
    };

    return this.poolManager.getPool(poolKey, config);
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
}

