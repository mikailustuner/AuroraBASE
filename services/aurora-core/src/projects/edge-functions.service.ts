import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEdgeFunctionDto } from './dto/create-edge-function.dto';
import { UpdateEdgeFunctionDto } from './dto/update-edge-function.dto';

@Injectable()
export class EdgeFunctionsService {
  private readonly logger = new Logger(EdgeFunctionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listFunctions(projectId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const functions = await this.prisma.projectEdgeFunction.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });

    // Group by name and get latest version
    const functionMap = new Map<string, any>();
    for (const func of functions) {
      const existing = functionMap.get(func.name);
      if (!existing || func.version > existing.version) {
        functionMap.set(func.name, func);
      }
    }

    return Array.from(functionMap.values());
  }

  async getFunction(projectId: string, name: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const func = await this.prisma.projectEdgeFunction.findFirst({
      where: { projectId, name },
      orderBy: { version: 'desc' },
    });

    if (!func) {
      throw new NotFoundException(`Function ${name} not found`);
    }

    return func;
  }

  async getFunctionVersions(projectId: string, name: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const functions = await this.prisma.projectEdgeFunction.findMany({
      where: { projectId, name },
      orderBy: { version: 'desc' },
    });

    return functions;
  }

  async createFunction(projectId: string, dto: CreateEdgeFunctionDto) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Get latest version
    const latest = await this.prisma.projectEdgeFunction.findFirst({
      where: { projectId, name: dto.name },
      orderBy: { version: 'desc' },
    });

    const version = latest ? latest.version + 1 : 1;

    const func = await this.prisma.projectEdgeFunction.create({
      data: {
        projectId,
        name: dto.name,
        code: dto.code,
        version,
        status: 'draft',
      },
    });

    return func;
  }

  async updateFunction(projectId: string, name: string, dto: UpdateEdgeFunctionDto) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    if (!dto.code) {
      return this.getFunction(projectId, name);
    }

    // Create new version
    const latest = await this.prisma.projectEdgeFunction.findFirst({
      where: { projectId, name },
      orderBy: { version: 'desc' },
    });

    if (!latest) {
      throw new NotFoundException(`Function ${name} not found`);
    }

    const func = await this.prisma.projectEdgeFunction.create({
      data: {
        projectId,
        name,
        code: dto.code,
        version: latest.version + 1,
        status: 'draft',
      },
    });

    return func;
  }

  async deployFunction(projectId: string, name: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const func = await this.getFunction(projectId, name);

    // TODO: Deploy to edge runtime
    // For now, just update status
    const updated = await this.prisma.projectEdgeFunction.update({
      where: { id: func.id },
      data: {
        status: 'deployed',
        deployedAt: new Date(),
      },
    });

    this.logger.log(`Function ${name} deployed for project ${projectId}`);

    return updated;
  }

  async deleteFunction(projectId: string, name: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    await this.prisma.projectEdgeFunction.deleteMany({
      where: { projectId, name },
    });

    return { message: 'Function deleted successfully' };
  }
}

