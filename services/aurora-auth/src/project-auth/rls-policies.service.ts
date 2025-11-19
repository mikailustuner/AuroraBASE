import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectDatabaseService } from './project-database.service';
import { HttpClient } from '@aurora/shared';
import { CreateRLSPolicyDto } from './dto/create-rls-policy.dto';
import { UpdateRLSPolicyDto } from './dto/update-rls-policy.dto';

@Injectable()
export class RLSPoliciesService {
  private readonly logger = new Logger(RLSPoliciesService.name);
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

  async listPolicies(projectId: string) {
    await this.verifyProject(projectId);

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
    await this.verifyProject(projectId);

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
    await this.verifyProject(projectId);

    await this.projectDb.executeQuery(
      projectId,
      `ALTER TABLE "${dto.tableName}" ENABLE ROW LEVEL SECURITY`,
    );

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

    await this.controlPlaneClient.post(`/projects/${projectId}/auth/policies/metadata`, {
      policyId: dto.policyId,
      tableName: dto.tableName,
      operation: dto.operation,
      definition: dto.definition,
    });

    return this.getPolicy(projectId, dto.tableName, dto.policyId);
  }

  async updatePolicy(
    projectId: string,
    tableName: string,
    policyId: string,
    dto: UpdateRLSPolicyDto,
  ) {
    await this.verifyProject(projectId);

    await this.projectDb.executeQuery(
      projectId,
      `DROP POLICY IF EXISTS "${policyId}" ON "${tableName}"`,
    );

    const metadataResponse = await this.controlPlaneClient.get(`/projects/${projectId}/auth/policies/${tableName}/${policyId}/metadata`);
    
    if (!metadataResponse.success || !metadataResponse.data) {
      throw new NotFoundException(`Policy ${policyId} not found`);
    }

    const existing = metadataResponse.data;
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

    await this.controlPlaneClient.patch(`/projects/${projectId}/auth/policies/${tableName}/${policyId}/metadata`, {
      ...(dto.operation && { operation: dto.operation }),
      ...(dto.definition && { definition: dto.definition }),
    });

    return this.getPolicy(projectId, tableName, policyId);
  }

  async deletePolicy(projectId: string, tableName: string, policyId: string) {
    await this.verifyProject(projectId);

    await this.projectDb.executeQuery(
      projectId,
      `DROP POLICY IF EXISTS "${policyId}" ON "${tableName}"`,
    );

    await this.controlPlaneClient.delete(`/projects/${projectId}/auth/policies/${tableName}/${policyId}/metadata`);

    return { message: 'Policy deleted successfully' };
  }

  private async verifyProject(projectId: string): Promise<void> {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}`);
    if (!response.success) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }
  }
}

