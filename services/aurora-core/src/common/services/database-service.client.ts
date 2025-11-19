import { Injectable, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseServiceClient } from './base-service.client';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class DatabaseServiceClient extends BaseServiceClient {
  constructor(
    config: ConfigService,
    @Optional() @Inject(MetricsService) metrics?: MetricsService,
  ) {
    super(config, 'database', 'http://aurora-database:4602', 4602, metrics, { timeout: 30000 });
  }

  async executeQuery(projectId: string, query: string, token: string) {
    return this.executeWithCircuitBreaker('executeQuery', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post('/database/query', { projectId, query });
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getSchema(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('getSchema', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/database/schema?projectId=${projectId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getTables(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('getTables', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/database/tables?projectId=${projectId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getTableData(projectId: string, tableName: string, limit?: number, offset?: number, token?: string) {
    return this.executeWithCircuitBreaker('getTableData', async () => {
      if (token) {
        this.client.setAuthToken(token);
      }
      try {
        const params = new URLSearchParams({ projectId, tableName });
        if (limit) params.append('limit', limit.toString());
        if (offset) params.append('offset', offset.toString());
        return await this.client.get(`/database/tables/${tableName}?${params.toString()}`);
      } finally {
        if (token) {
          this.client.removeAuthToken();
        }
      }
    });
  }

  async insertRow(projectId: string, tableName: string, data: Record<string, any>, token: string) {
    return this.executeWithCircuitBreaker('insertRow', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/database/tables/${tableName}/rows`, { projectId, ...data });
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async updateRow(projectId: string, tableName: string, id: string, data: Record<string, any>, token: string) {
    return this.executeWithCircuitBreaker('updateRow', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.patch(`/database/tables/${tableName}/rows/${id}`, { projectId, ...data });
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteRow(projectId: string, tableName: string, id: string, token: string) {
    return this.executeWithCircuitBreaker('deleteRow', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/database/tables/${tableName}/rows/${id}?projectId=${projectId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }
}

