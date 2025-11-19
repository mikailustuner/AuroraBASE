import { Injectable, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseServiceClient } from './base-service.client';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class FunctionsServiceClient extends BaseServiceClient {
  constructor(
    config: ConfigService,
    @Optional() @Inject(MetricsService) metrics?: MetricsService,
  ) {
    super(config, 'functions', 'http://aurora-functions:4605', 4605, metrics, { timeout: 30000 });
  }

  async listFunctions(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('listFunctions', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/functions`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getFunction(projectId: string, functionName: string, token: string) {
    return this.executeWithCircuitBreaker('getFunction', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/functions/${functionName}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async createFunction(projectId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('createFunction', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/projects/${projectId}/functions`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async updateFunction(projectId: string, functionName: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('updateFunction', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.patch(`/projects/${projectId}/functions/${functionName}`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteFunction(projectId: string, functionName: string, token: string) {
    return this.executeWithCircuitBreaker('deleteFunction', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/projects/${projectId}/functions/${functionName}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deployFunction(projectId: string, functionName: string, token: string) {
    return this.executeWithCircuitBreaker('deployFunction', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/projects/${projectId}/functions/${functionName}/deploy`, {});
      } finally {
        this.client.removeAuthToken();
      }
    });
  }
}

