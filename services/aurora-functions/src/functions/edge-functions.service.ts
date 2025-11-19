import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateEdgeFunctionDto } from './dto/create-edge-function.dto';
import { UpdateEdgeFunctionDto } from './dto/update-edge-function.dto';

@Injectable()
export class EdgeFunctionsService {
  private readonly logger = new Logger(EdgeFunctionsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listFunctions(projectId: string) {
    return this.prisma.projectEdgeFunction.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getFunction(projectId: string, name: string, version?: number) {
    const where: any = { projectId, name };
    if (version) {
      where.version = version;
    }

    const function_ = await this.prisma.projectEdgeFunction.findFirst({
      where,
      orderBy: { version: 'desc' },
    });

    if (!function_) {
      throw new NotFoundException(`Function ${name} not found`);
    }

    return function_;
  }

  async createFunction(projectId: string, dto: CreateEdgeFunctionDto) {
    // Get latest version
    const latest = await this.prisma.projectEdgeFunction.findFirst({
      where: { projectId, name: dto.name },
      orderBy: { version: 'desc' },
    });

    const version = latest ? latest.version + 1 : 1;

    return this.prisma.projectEdgeFunction.create({
      data: {
        projectId,
        name: dto.name,
        code: dto.code,
        version,
        status: 'draft',
      },
    });
  }

  async updateFunction(projectId: string, name: string, dto: UpdateEdgeFunctionDto) {
    const latest = await this.getFunction(projectId, name);

    if (dto.code && dto.code !== latest.code) {
      // Create new version
      return this.createFunction(projectId, {
        name: latest.name,
        code: dto.code,
      });
    }

    return this.prisma.projectEdgeFunction.update({
      where: { id: latest.id },
      data: {
        ...(dto.status && { status: dto.status }),
        ...(dto.status === 'deployed' && { deployedAt: new Date() }),
      },
    });
  }

  async deleteFunction(projectId: string, name: string) {
    await this.prisma.projectEdgeFunction.deleteMany({
      where: { projectId, name },
    });

    return { message: 'Function deleted successfully' };
  }
}

