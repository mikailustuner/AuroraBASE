import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { ProjectDatabaseService } from './project-database.service';
import { CreateRLSPolicyDto } from './dto/create-rls-policy.dto';
import { UpdateRLSPolicyDto } from './dto/update-rls-policy.dto';

@Injectable()
export class RLSPoliciesService {
  private readonly logger = new Logger(RLSPoliciesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly projectDb: ProjectDatabaseService,
  ) {}

  async listPolicies(projectId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Query from PostgreSQL system view
    const policies = await this.projectDb.executeQuery(
      projectId,
      `SELECT 
        schemaname,
        tablename,
        policyname as policy_id,
        permissive,
        roles,
        cmd as operation,
        qual as using_expression,
        with_check as with_check_expression
       FROM pg_policies
       WHERE schemaname = 'public'
       ORDER BY tablename, policyname`,
    );

    return policies;
  }

  async getPolicy(projectId: string, tableName: string, policyId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    const policies = await this.projectDb.executeQuery(
      projectId,
      `SELECT 
        schemaname,
        tablename,
        policyname as policy_id,
        permissive,
        roles,
        cmd as operation,
        qual as using_expression,
        with_check as with_check_expression
       FROM pg_policies
       WHERE schemaname = 'public' AND tablename = $1 AND policyname = $2`,
      [tableName, policyId],
    );

    if (policies.length === 0) {
      throw new NotFoundException(`Policy ${policyId} not found on table ${tableName}`);
    }

    return policies[0];
  }

  async createPolicy(projectId: string, dto: CreateRLSPolicyDto) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Enable RLS on table if not already enabled
    await this.projectDb.executeQuery(
      projectId,
      `ALTER TABLE "${dto.tableName}" ENABLE ROW LEVEL SECURITY`,
    );

    // Create policy
    const cmd = dto.operation.toUpperCase();
    let policySQL = `CREATE POLICY "${dto.policyId}" ON "${dto.tableName}"`;

    if (cmd !== 'ALL') {
      policySQL += ` FOR ${cmd}`;
    }

    policySQL += ` USING (${dto.definition})`;

    try {
      await this.projectDb.executeQuery(projectId, policySQL);
    } catch (error: any) {
      this.logger.error(`Failed to create RLS policy: ${error.message}`);
      throw new BadRequestException(`Failed to create policy: ${error.message}`);
    }

    // Store metadata in control plane
    await this.prisma.projectRLSPolicy.create({
      data: {
        projectId,
        policyId: dto.policyId,
        tableName: dto.tableName,
        operation: dto.operation,
        definition: dto.definition,
      },
    });

    return this.getPolicy(projectId, dto.tableName, dto.policyId);
  }

  async updatePolicy(
    projectId: string,
    tableName: string,
    policyId: string,
    dto: UpdateRLSPolicyDto,
  ) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    // Drop existing policy
    await this.projectDb.executeQuery(
      projectId,
      `DROP POLICY IF EXISTS "${policyId}" ON "${tableName}"`,
    );

    // Get existing policy metadata
    const existing = await this.prisma.projectRLSPolicy.findFirst({
      where: { projectId, policyId, tableName },
    });

    if (!existing) {
      throw new NotFoundException(`Policy ${policyId} not found`);
    }

    // Recreate with updated values
    const operation = dto.operation || existing.operation;
    const definition = dto.definition || existing.definition;

    const cmd = operation.toUpperCase();
    let policySQL = `CREATE POLICY "${policyId}" ON "${tableName}"`;

    if (cmd !== 'ALL') {
      policySQL += ` FOR ${cmd}`;
    }

    policySQL += ` USING (${definition})`;

    try {
      await this.projectDb.executeQuery(projectId, policySQL);
    } catch (error: any) {
      this.logger.error(`Failed to update RLS policy: ${error.message}`);
      throw new BadRequestException(`Failed to update policy: ${error.message}`);
    }

    // Update control plane
    await this.prisma.projectRLSPolicy.updateMany({
      where: { projectId, policyId, tableName },
      data: {
        ...(dto.operation && { operation: dto.operation }),
        ...(dto.definition && { definition: dto.definition }),
      },
    });

    return this.getPolicy(projectId, tableName, policyId);
  }

  async deletePolicy(projectId: string, tableName: string, policyId: string) {
    await this.prisma.project.findUniqueOrThrow({ where: { id: projectId } });

    await this.projectDb.executeQuery(
      projectId,
      `DROP POLICY IF EXISTS "${policyId}" ON "${tableName}"`,
    );

    await this.prisma.projectRLSPolicy.deleteMany({
      where: { projectId, policyId, tableName },
    });

    return { message: 'Policy deleted successfully' };
  }
}

