import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectDatabaseService } from './project-database.service';
import { HttpClient } from '@aurora/shared';
import { CreateAuthProviderDto } from './dto/create-auth-provider.dto';
import { UpdateAuthProviderDto } from './dto/update-auth-provider.dto';

@Injectable()
export class AuthProvidersService {
  private readonly logger = new Logger(AuthProvidersService.name);
  private readonly controlPlaneClient: HttpClient;

  constructor(
    private readonly projectDb: ProjectDatabaseService,
    private readonly config: ConfigService,
  ) {
    const controlPlaneUrl = config.get<string>('controlPlane.url') || 'http://aurora-control-plane:4600';
    this.controlPlaneClient = new HttpClient({
      baseURL: controlPlaneUrl,
      timeout: 10000,
    });
  }

  async listProviders(projectId: string) {
    await this.verifyProject(projectId);

    const providers = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, provider_id, provider_type, enabled, config, created_at, updated_at 
       FROM auth.providers 
       ORDER BY created_at DESC`,
    );

    return providers;
  }

  async getProvider(projectId: string, providerId: string) {
    await this.verifyProject(projectId);

    const providers = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, provider_id, provider_type, enabled, config, created_at, updated_at 
       FROM auth.providers 
       WHERE provider_id = $1`,
      [providerId],
    );

    if (providers.length === 0) {
      throw new NotFoundException(`Provider ${providerId} not found`);
    }

    return providers[0];
  }

  async createProvider(projectId: string, dto: CreateAuthProviderDto) {
    await this.verifyProject(projectId);

    const result = await this.projectDb.executeQuery(
      projectId,
      `INSERT INTO auth.providers (provider_id, provider_type, enabled, config, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       RETURNING id, provider_id, provider_type, enabled, config, created_at, updated_at`,
      [dto.providerId, dto.type, dto.enabled ?? true, JSON.stringify(dto.config)],
    );

    await this.controlPlaneClient.post(`/projects/${projectId}/auth/providers/metadata`, {
      providerId: dto.providerId,
      type: dto.type,
      enabled: dto.enabled ?? true,
      config: dto.config,
    });

    return result[0];
  }

  async updateProvider(projectId: string, providerId: string, dto: UpdateAuthProviderDto) {
    await this.verifyProject(projectId);

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (dto.enabled !== undefined) {
      updates.push(`enabled = $${paramIndex++}`);
      params.push(dto.enabled);
    }

    if (dto.config) {
      updates.push(`config = $${paramIndex++}`);
      params.push(JSON.stringify(dto.config));
    }

    if (updates.length === 0) {
      return this.getProvider(projectId, providerId);
    }

    updates.push(`updated_at = NOW()`);
    params.push(providerId);

    const result = await this.projectDb.executeQuery(
      projectId,
      `UPDATE auth.providers 
       SET ${updates.join(', ')}
       WHERE provider_id = $${paramIndex}
       RETURNING id, provider_id, provider_type, enabled, config, created_at, updated_at`,
      params,
    );

    await this.controlPlaneClient.patch(`/projects/${projectId}/auth/providers/${providerId}/metadata`, {
      ...(dto.enabled !== undefined && { enabled: dto.enabled }),
      ...(dto.config && { config: dto.config }),
    });

    return result[0];
  }

  async deleteProvider(projectId: string, providerId: string) {
    await this.verifyProject(projectId);

    await this.projectDb.executeQuery(
      projectId,
      `DELETE FROM auth.providers WHERE provider_id = $1`,
      [providerId],
    );

    await this.controlPlaneClient.delete(`/projects/${projectId}/auth/providers/${providerId}/metadata`);

    return { message: 'Provider deleted successfully' };
  }

  private async verifyProject(projectId: string): Promise<void> {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}`);
    if (!response.success) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }
  }
}

