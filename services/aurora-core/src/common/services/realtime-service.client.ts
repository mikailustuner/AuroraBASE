import { Injectable, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseServiceClient } from './base-service.client';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class RealtimeServiceClient extends BaseServiceClient {
  constructor(
    config: ConfigService,
    @Optional() @Inject(MetricsService) metrics?: MetricsService,
  ) {
    super(config, 'realtime', 'http://aurora-realtime:4604', 4604, metrics, { timeout: 10000 });
  }

  async listChannels(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('listChannels', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/realtime/channels`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async createChannel(projectId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('createChannel', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/projects/${projectId}/realtime/channels`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async updateChannel(projectId: string, channelId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('updateChannel', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.patch(`/projects/${projectId}/realtime/channels/${channelId}`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteChannel(projectId: string, channelId: string, token: string) {
    return this.executeWithCircuitBreaker('deleteChannel', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/projects/${projectId}/realtime/channels/${channelId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getChannelSubscriptions(projectId: string, channelId: string, token: string) {
    return this.executeWithCircuitBreaker('getChannelSubscriptions', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/realtime/channels/${channelId}/subscriptions`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }
}

