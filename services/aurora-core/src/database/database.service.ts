import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { Pool } from 'pg';

@Injectable()
export class DatabaseService {
  private readonly logger = new Logger(DatabaseService.name);
  private readonly pool: Pool;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {
    const databaseUrl = config.get<string>('databaseUrl');
    this.pool = new Pool({
      connectionString: databaseUrl,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    this.pool.on('error', (err) => {
      this.logger.error('Unexpected error on idle client', err);
    });
  }

  async executeQuery(query: string): Promise<{ columns: string[]; rows: any[]; rowCount: number }> {
    // Safety checks
    const trimmedQuery = query.trim().toUpperCase();
    
    // Block dangerous operations in production (can be made configurable)
    const dangerousKeywords = ['DROP', 'TRUNCATE', 'DELETE', 'ALTER', 'CREATE', 'GRANT', 'REVOKE'];
    const isDangerous = dangerousKeywords.some((keyword) => trimmedQuery.includes(keyword));
    
    // For now, allow all queries but log dangerous ones
    if (isDangerous) {
      this.logger.warn(`Potentially dangerous query executed: ${query.substring(0, 100)}`);
    }

    const client = await this.pool.connect();
    const startTime = Date.now();

    try {
      const result = await client.query(query);
      const executionTime = Date.now() - startTime;

      this.logger.log(`Query executed in ${executionTime}ms`);

      return {
        columns: result.fields.map((field) => field.name),
        rows: result.rows,
        rowCount: result.rowCount || 0,
      };
    } catch (error: any) {
      this.logger.error('Query execution failed', error);
      throw new BadRequestException(`Query execution failed: ${error.message}`);
    } finally {
      client.release();
    }
  }

  async getSchema(): Promise<any> {
    const client = await this.pool.connect();
    try {
      // Get all tables
      const tablesResult = await client.query(`
        SELECT 
          table_schema,
          table_name,
          table_type
        FROM information_schema.tables
        WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
        ORDER BY table_schema, table_name;
      `);

      // Get columns for each table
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
            ORDER BY ordinal_position;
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

  async getTables(): Promise<string[]> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(`
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public'
        ORDER BY table_name;
      `);

      return result.rows.map((row) => row.table_name);
    } finally {
      client.release();
    }
  }

  async getTableData(tableName: string, limit: number = 100, offset: number = 0): Promise<any> {
    const client = await this.pool.connect();
    try {
      // Validate table name to prevent SQL injection
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new BadRequestException('Invalid table name');
      }

      const countResult = await client.query(`SELECT COUNT(*) as count FROM "${tableName}";`);
      const dataResult = await client.query(`SELECT * FROM "${tableName}" LIMIT $1 OFFSET $2;`, [limit, offset]);

      return {
        columns: dataResult.fields.map((field) => field.name),
        rows: dataResult.rows,
        total: parseInt(countResult.rows[0].count, 10),
        limit,
        offset,
      };
    } finally {
      client.release();
    }
  }

  async insertRow(tableName: string, data: Record<string, any>): Promise<any> {
    const client = await this.pool.connect();
    try {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new BadRequestException('Invalid table name');
      }

      const columns = Object.keys(data);
      const values = Object.values(data);
      const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');

      const query = `INSERT INTO "${tableName}" (${columns.map((c) => `"${c}"`).join(', ')}) VALUES (${placeholders}) RETURNING *;`;
      
      const result = await client.query(query, values);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async updateRow(tableName: string, id: string, data: Record<string, any>): Promise<any> {
    const client = await this.pool.connect();
    try {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new BadRequestException('Invalid table name');
      }

      const columns = Object.keys(data);
      const values = Object.values(data);
      const setClause = columns.map((col, i) => `"${col}" = $${i + 1}`).join(', ');

      const query = `UPDATE "${tableName}" SET ${setClause} WHERE id = $${values.length + 1} RETURNING *;`;
      
      const result = await client.query(query, [...values, id]);
      if (result.rows.length === 0) {
        throw new BadRequestException('Row not found');
      }
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  async deleteRow(tableName: string, id: string): Promise<void> {
    const client = await this.pool.connect();
    try {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new BadRequestException('Invalid table name');
      }

      const result = await client.query(`DELETE FROM "${tableName}" WHERE id = $1;`, [id]);
      if (result.rowCount === 0) {
        throw new BadRequestException('Row not found');
      }
    } finally {
      client.release();
    }
  }
}

