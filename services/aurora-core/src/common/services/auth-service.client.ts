import { Injectable, Optional, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BaseServiceClient } from './base-service.client';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class AuthServiceClient extends BaseServiceClient {
  constructor(
    config: ConfigService,
    @Optional() @Inject(MetricsService) metrics?: MetricsService,
  ) {
    super(config, 'auth', 'http://aurora-auth:4601', 4601, metrics, { timeout: 10000 });
  }

  async login(username: string, password: string) {
    return this.executeWithCircuitBreaker('login', () =>
      this.client.post('/auth/login', { username, password }),
    );
  }

  async verify2FA(username: string, code: string) {
    return this.executeWithCircuitBreaker('verify2FA', () =>
      this.client.post('/auth/verify-2fa', { username, code }),
    );
  }

  async refreshToken(refreshToken: string) {
    return this.executeWithCircuitBreaker('refreshToken', () =>
      this.client.post('/auth/refresh', { refreshToken }),
    );
  }

  async logout(refreshToken: string) {
    return this.executeWithCircuitBreaker('logout', () =>
      this.client.post('/auth/logout', { refreshToken }),
    );
  }

  async getMe(token: string) {
    return this.executeWithCircuitBreaker('getMe', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get('/auth/me');
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async setup2FA(token: string) {
    return this.executeWithCircuitBreaker('setup2FA', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post('/auth/setup-2fa', {});
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async enable2FA(token: string, code: string) {
    return this.executeWithCircuitBreaker('enable2FA', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post('/auth/enable-2fa', { code });
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  // Project auth endpoints
  async getProjectAuthUsers(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('getProjectAuthUsers', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/auth/users`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async createProjectAuthUser(projectId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('createProjectAuthUser', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/projects/${projectId}/auth/users`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async updateProjectAuthUser(projectId: string, userId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('updateProjectAuthUser', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.patch(`/projects/${projectId}/auth/users/${userId}`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteProjectAuthUser(projectId: string, userId: string, token: string) {
    return this.executeWithCircuitBreaker('deleteProjectAuthUser', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/projects/${projectId}/auth/users/${userId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getProjectAuthProviders(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('getProjectAuthProviders', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/auth/providers`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async createProjectAuthProvider(projectId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('createProjectAuthProvider', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/projects/${projectId}/auth/providers`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async updateProjectAuthProvider(projectId: string, providerId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('updateProjectAuthProvider', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.patch(`/projects/${projectId}/auth/providers/${providerId}`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteProjectAuthProvider(projectId: string, providerId: string, token: string) {
    return this.executeWithCircuitBreaker('deleteProjectAuthProvider', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/projects/${projectId}/auth/providers/${providerId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async getProjectRLSPolicies(projectId: string, token: string) {
    return this.executeWithCircuitBreaker('getProjectRLSPolicies', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.get(`/projects/${projectId}/auth/policies`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async createProjectRLSPolicy(projectId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('createProjectRLSPolicy', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.post(`/projects/${projectId}/auth/policies`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async updateProjectRLSPolicy(projectId: string, policyId: string, data: any, token: string) {
    return this.executeWithCircuitBreaker('updateProjectRLSPolicy', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.patch(`/projects/${projectId}/auth/policies/${policyId}`, data);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }

  async deleteProjectRLSPolicy(projectId: string, policyId: string, token: string) {
    return this.executeWithCircuitBreaker('deleteProjectRLSPolicy', async () => {
      this.client.setAuthToken(token);
      try {
        return await this.client.delete(`/projects/${projectId}/auth/policies/${policyId}`);
      } finally {
        this.client.removeAuthToken();
      }
    });
  }
}

