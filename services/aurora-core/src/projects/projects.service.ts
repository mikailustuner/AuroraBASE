import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProvisioningService } from '../provisioning/provisioning.service';
import { TenancyService } from '../tenancy/tenancy.service';
import { KeysService } from '../keys/keys.service';
import { CacheService } from '../common/cache/cache.service';
import { ProjectConfigService } from './project-config.service';
import { PostgresProvider } from '../providers/postgres.provider';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

@Injectable()
export class ProjectsService {
  private readonly logger = new Logger(ProjectsService.name);
  private readonly cacheKey = 'projects:list';

  constructor(
    private readonly prisma: PrismaService,
    private readonly provisioning: ProvisioningService,
    private readonly tenancy: TenancyService,
    private readonly keys: KeysService,
    private readonly cache: CacheService,
    private readonly configService: ProjectConfigService,
    private readonly postgresProvider: PostgresProvider,
  ) {}

  async create(dto: CreateProjectDto) {
    const project = await this.prisma.project.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        status: 'provisioning',
      },
    });

    await this.tenancy.createNamespace(project.slug);
    await this.provisioning.enqueueFullProvision(project);
    await this.keys.seedProjectKeys(project.id);
    await this.keys.rotateJwtSecret(project.id);

    // Invalidate cache
    await this.cache.delete(this.cacheKey);

    return project;
  }

  async findAll(limit?: number, offset?: number) {
    // If pagination is requested, don't use cache
    if (limit !== undefined || offset !== undefined) {
      const projects = await this.prisma.project.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      });
      const total = await this.prisma.project.count();
      return {
        data: projects,
        pagination: {
          limit: limit ?? total,
          offset: offset ?? 0,
          total,
        },
      };
    }

    // Try to get from cache first (only for non-paginated requests)
    const cached = await this.cache.get(this.cacheKey);
    if (cached) {
      return cached;
    }

    // Fetch from database
    const projects = await this.prisma.project.findMany({ orderBy: { createdAt: 'desc' } });

    // Cache for 1 minute
    await this.cache.set(this.cacheKey, projects, 60);

    return projects;
  }

  findOne(id: string) {
    return this.prisma.project.findUniqueOrThrow({ where: { id } });
  }

  async update(id: string, dto: UpdateProjectDto) {
    const project = await this.prisma.project.update({ data: dto, where: { id } });
    
    // Invalidate caches
    await this.cache.delete(this.cacheKey);
    await this.configService.invalidateCache(id);

    return project;
  }

  async remove(id: string) {
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id } });
    await this.provisioning.enqueueDestroy(project.slug);
    const updated = await this.prisma.project.update({ where: { id }, data: { status: 'deleting' } });
    
    // Invalidate caches
    await this.cache.delete(this.cacheKey);
    await this.configService.invalidateCache(id);

    return updated;
  }

  async getProjectDatabaseInstance(projectId: string) {
    const project = await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });
    const dbInstance = await this.postgresProvider.getDatabase(project.slug);
    return dbInstance;
  }
}