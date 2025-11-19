import { Controller, Post, Get, Body, Param, Query, UseGuards, ParseIntPipe } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { QueryDto } from './dto/query.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('database')
@UseGuards(AuthGuard)
export class DatabaseController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Post('query')
  async executeQuery(@Body() dto: QueryDto) {
    return this.databaseService.executeQuery(dto.query);
  }

  @Get('schema')
  async getSchema() {
    return this.databaseService.getSchema();
  }

  @Get('tables')
  async getTables() {
    return this.databaseService.getTables();
  }

  @Get('tables/:tableName')
  async getTableData(
    @Param('tableName') tableName: string,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
  ) {
    return this.databaseService.getTableData(tableName, limit || 100, offset || 0);
  }

  @Post('tables/:tableName/rows')
  async insertRow(@Param('tableName') tableName: string, @Body() data: Record<string, any>) {
    return this.databaseService.insertRow(tableName, data);
  }

  @Post('tables/:tableName/rows/:id')
  async updateRow(
    @Param('tableName') tableName: string,
    @Param('id') id: string,
    @Body() data: Record<string, any>,
  ) {
    return this.databaseService.updateRow(tableName, id, data);
  }

  @Post('tables/:tableName/rows/:id/delete')
  async deleteRow(@Param('tableName') tableName: string, @Param('id') id: string) {
    await this.databaseService.deleteRow(tableName, id);
    return { message: 'Row deleted successfully' };
  }
}

