import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectDatabaseService } from './project-database.service';
import { CreateAuthProviderDto } from './dto/create-auth-provider.dto';
import { UpdateAuthProviderDto } from './dto/update-auth-provider.dto';

@Injectable()
export class AuthProvidersService {
  private readonly logger = new Logger(AuthProvidersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly projectDb: ProjectDatabaseService,
  ) {}

  async listProviders(projectId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Query from project database
    const providers = await this.projectDb.executeQuery(
      projectId,
      `SELECT id, provider_id, provider_type, enabled, config, created_at, updated_at 
       FROM auth.providers 
       ORDER BY created_at DESC`,
    );

    return providers;
  }

  async getProvider(projectId: string, providerId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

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
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const result = await this.projectDb.executeQuery(
      projectId,
      `INSERT INTO auth.providers (provider_id, provider_type, enabled, config, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       RETURNING id, provider_id, provider_type, enabled, config, created_at, updated_at`,
      [dto.providerId, dto.type, dto.enabled ?? true, JSON.stringify(dto.config)],
    );

    // Store in control plane
    await this.prisma.projectAuthProvider.create({
      data: {
        projectId,
        providerId: dto.providerId,
        type: dto.type,
        enabled: dto.enabled ?? true,
        config: dto.config,
      },
    });

    return result[0];
  }

  async updateProvider(projectId: string, providerId: string, dto: UpdateAuthProviderDto) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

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

    // Update control plane
    await this.prisma.projectAuthProvider.updateMany({
      where: { projectId, providerId },
      data: {
        ...(dto.enabled !== undefined && { enabled: dto.enabled }),
        ...(dto.config && { config: dto.config }),
      },
    });

    return result[0];
  }

  async deleteProvider(projectId: string, providerId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    await this.projectDb.executeQuery(
      projectId,
      `DELETE FROM auth.providers WHERE provider_id = $1`,
      [providerId],
    );

    await this.prisma.projectAuthProvider.deleteMany({
      where: { projectId, providerId },
    });

    return { message: 'Provider deleted successfully' };
  }
}

