import { Controller, Post, Get, Body, Param, UseGuards, Query } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { QueryDto } from './dto/query.dto';
import { AuthGuard } from './auth.guard';

@Controller('database')
@UseGuards(AuthGuard)
export class DatabaseController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post('query')
  async executeQuery(@Body() dto: QueryDto & { projectId: string }) {
    return this.databaseService.executeQuery(dto.projectId, dto.query, dto.params);
  }

  @Get('schema')
  async getSchema(
    @Query('projectId') projectId: string,
    @Query('schema') schemaName?: string,
  ) {
    return this.databaseService.getSchema(projectId, schemaName || 'public');
  }

  @Get('tables')
  async listTables(
    @Query('projectId') projectId: string,
    @Query('schema') schemaName?: string,
  ) {
    return this.databaseService.listTables(projectId, schemaName || 'public');
  }

  @Get('tables/:tableName')
  async getTableData(
    @Query('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    const pool = await this.databaseService.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      // Validate table name
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new Error('Invalid table name');
      }

      const countResult = await client.query(`SELECT COUNT(*) as count FROM "${tableName}";`);
      const dataResult = await client.query(
        `SELECT * FROM "${tableName}" LIMIT $1 OFFSET $2;`,
        [limit || 100, offset || 0],
      );

      return {
        columns: dataResult.fields.map((f) => f.name),
        rows: dataResult.rows,
        total: parseInt(countResult.rows[0].count, 10),
        limit: limit || 100,
        offset: offset || 0,
      };
    } finally {
      client.release();
    }
  }

  @Post('tables/:tableName/rows')
  async insertRow(
    @Query('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Body() data: Record<string, any>,
  ) {
    const pool = await this.databaseService.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new Error('Invalid table name');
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

  @Post('tables/:tableName/rows/:id')
  async updateRow(
    @Query('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Param('id') id: string,
    @Body() data: Record<string, any>,
  ) {
    const pool = await this.databaseService.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new Error('Invalid table name');
      }

      const columns = Object.keys(data);
      const values = Object.values(data);
      const setClause = columns.map((col, i) => `"${col}" = $${i + 1}`).join(', ');

      const query = `UPDATE "${tableName}" SET ${setClause} WHERE id = $${values.length + 1} RETURNING *;`;

      const result = await client.query(query, [...values, id]);
      if (result.rows.length === 0) {
        throw new Error('Row not found');
      }
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  @Post('tables/:tableName/rows/:id/delete')
  async deleteRow(
    @Query('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Param('id') id: string,
  ) {
    const pool = await this.databaseService.getProjectPool(projectId);
    const client = await pool.connect();
    try {
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(tableName)) {
        throw new Error('Invalid table name');
      }

      const result = await client.query(`DELETE FROM "${tableName}" WHERE id = $1;`, [id]);
      if (result.rowCount === 0) {
        throw new Error('Row not found');
      }
      return { message: 'Row deleted successfully' };
    } finally {
      client.release();
    }
  }
}

