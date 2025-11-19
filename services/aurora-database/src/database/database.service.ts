import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpClient, PoolManager, DatabaseConfig } from '@aurora/shared';

export interface QueryResult {
  rows: any[];
  rowCount: number;
  fields: any[];
}

@Injectable()
export class DatabaseService {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly poolManager = new PoolManager();
  private readonly controlPlaneClient: HttpClient;

  constructor(private readonly config: ConfigService) {
    const controlPlaneUrl = config.get<string>('controlPlane.url') || 'http://aurora-control-plane:4600';
    this.controlPlaneClient = new HttpClient({
      baseURL: controlPlaneUrl,
      timeout: 10000,
    });
  }

  async getProjectDatabase(projectId: string) {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}/database`);
    
    if (!response.success || !response.data) {
      throw new BadRequestException(`Failed to get database for project ${projectId}`);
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

  async executeQuery(projectId: string, query: string, params?: any[]): Promise<QueryResult> {
    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const result = await client.query(query, params);
      return {
        rows: result.rows,
        rowCount: result.rowCount || 0,
        fields: result.fields.map((f) => ({
          name: f.name,
          dataTypeID: f.dataTypeID,
        })),
      };
    } catch (error: any) {
      this.logger.error(`Query execution failed for project ${projectId}`, error);
      throw new BadRequestException(`Query execution failed: ${error.message}`);
    } finally {
      client.release();
    }
  }

  async getSchema(projectId: string, schemaName: string = 'public') {
    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const tablesResult = await client.query(`
        SELECT 
          table_schema,
          table_name,
          table_type
        FROM information_schema.tables
        WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
        ORDER BY table_schema, table_name
      `);

      const tables = await Promise.all(
        tablesResult.rows.map(async (table) => {
          const columnsResult = await client.query(`
            SELECT 
              column_name,
              data_type,
              is_nullable,
              column_default
            FROM information_schema.columns
            WHERE table_schema = $1 AND table_name = $2
            ORDER BY ordinal_position
          `, [table.table_schema, table.table_name]);

          return {
            ...table,
            columns: columnsResult.rows,
          };
        }),
      );

      return { tables };
    } finally {
      client.release();
    }
  }

  async getTableInfo(projectId: string, tableName: string, schemaName: string = 'public') {
    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const columns = await client.query(`
        SELECT 
          column_name,
          data_type,
          is_nullable,
          column_default,
          character_maximum_length,
          numeric_precision,
          numeric_scale
        FROM information_schema.columns
        WHERE table_schema = $1 AND table_name = $2
        ORDER BY ordinal_position
      `, [schemaName, tableName]);

      const constraints = await client.query(`
        SELECT 
          constraint_name,
          constraint_type
        FROM information_schema.table_constraints
        WHERE table_schema = $1 AND table_name = $2
      `, [schemaName, tableName]);

      const indexes = await client.query(`
        SELECT 
          indexname,
          indexdef
        FROM pg_indexes
        WHERE schemaname = $1 AND tablename = $2
      `, [schemaName, tableName]);

      return {
        table: tableName,
        schema: schemaName,
        columns: columns.rows,
        constraints: constraints.rows,
        indexes: indexes.rows,
      };
    } finally {
      client.release();
    }
  }

  async listTables(projectId: string, schemaName: string = 'public') {
    const pool = await this.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      const result = await client.query(`
        SELECT 
          table_name,
          table_type
        FROM information_schema.tables
        WHERE table_schema = $1
        ORDER BY table_name
      `, [schemaName]);

      return result.rows;
    } finally {
      client.release();
    }
  }
}

