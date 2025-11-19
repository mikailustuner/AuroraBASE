import { Injectable, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseServiceClient } from './base-service.client';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class StorageServiceClient extends BaseServiceClient {
  constructor(
    config: ConfigService,
    @Optional() @Inject(MetricsService) metrics?: MetricsService,
  ) {
    super(config, 'storage', 'http://aurora-storage:4603', 4603, metrics, { timeout: 60000 });
  }

  async listBuckets(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('listBuckets', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/storage/buckets?projectId=${projectId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async createBucket(projectId: string, bucketName: string, token: string) {
    return this.executeWithCircuitBreaker('createBucket', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post('/storage/buckets', { projectId, name: bucketName });
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteBucket(projectId: string, bucketName: string, token: string) {
    return this.executeWithCircuitBreaker('deleteBucket', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/storage/buckets/${bucketName}?projectId=${projectId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async listFiles(projectId: string, bucketName: string, prefix?: string, token?: string) {
    return this.executeWithCircuitBreaker('listFiles', async () => {
      if (token) {
        this.client.setAuthToken(token);
      }
      try {
        const params = new URLSearchParams({ projectId });
        if (prefix) params.append('prefix', prefix);
        return await this.client.get(`/storage/buckets/${bucketName}/files?${params.toString()}`);
      } finally {
        if (token) {
          this.client.removeAuthToken();
        }
      }
    });
  }

  async uploadFile(projectId: string, bucketName: string, fileName: string, file: Buffer, token: string) {
    return this.executeWithCircuitBreaker('uploadFile', async () => {
      this.client.setAuthToken(token);
      try {
        // Note: This is a simplified version. For actual file uploads, you might need FormData
        return await this.client.post(`/storage/buckets/${bucketName}/upload`, {
          projectId,
          fileName,
          file: file.toString('base64'),
        });
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteFile(projectId: string, bucketName: string, fileName: string, token: string) {
    return this.executeWithCircuitBreaker('deleteFile', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/storage/buckets/${bucketName}/files/${fileName}?projectId=${projectId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getFileUrl(projectId: string, bucketName: string, fileName: string, expiresIn?: number, token?: string) {
    return this.executeWithCircuitBreaker('getFileUrl', async () => {
      if (token) {
        this.client.setAuthToken(token);
      }
      try {
        const params = new URLSearchParams({ projectId });
        if (expiresIn) params.append('expiresIn', expiresIn.toString());
        return await this.client.get(`/storage/buckets/${bucketName}/files/${fileName}/url?${params.toString()}`);
      } finally {
        if (token) {
          this.client.removeAuthToken();
        }
      }
    });
  }
}

