import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { CacheService } from '../common/cache/cache.service';

@Injectable()
export class ProjectConfigService {
  private readonly cacheKeyPrefix = 'project:config:';

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
  ) {}

  async getProjectConfig(projectId: string) {
    return this.build(projectId);
  }

  async build(projectId: string) {
    const cacheKey = `${this.cacheKeyPrefix}${projectId}`;
    
    // Try to get from cache first
    const cached = await this.cache.get(cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from database
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId }, include: { apiKeys: true, storage: true } });
    const baseDomain = this.config.get<string>('controlPlaneDomain');
    const projectHost = `${project.slug}.apps.${baseDomain}`;
    const publicKey = project.apiKeys.find((key: { type: string; key: string }) => key.type === 'public')?.key;
    const serviceKey = project.apiKeys.find((key: { type: string; key: string }) => key.type === 'service')?.key;

    const config = {
      projectId: project.id,
      projectSlug: project.slug,
      apiUrl: `https://${projectHost}/nova`,
      graphqlUrl: `https://${projectHost}/graphql`,
      authUrl: `https://${projectHost}/auth`,
      storageUrl: `https://${projectHost}/storage`,
      realtimeUrl: `wss://${projectHost}/realtime`,
      eventUrl: `https://${projectHost}/events`,
      anonKey: publicKey,
      serviceKey,
      jwtSecret: project.jwtSecret,
    };

    // Cache for 5 minutes
    await this.cache.set(cacheKey, config, 300);

    return config;
  }

  async invalidateCache(projectId: string): Promise<void> {
    const cacheKey = `${this.cacheKeyPrefix}${projectId}`;
    await this.cache.delete(cacheKey);
  }
}