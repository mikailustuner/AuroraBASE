import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { RLSPoliciesService } from './rls-policies.service';
import { CreateRLSPolicyDto } from './dto/create-rls-policy.dto';
import { UpdateRLSPolicyDto } from './dto/update-rls-policy.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('projects/:projectId/auth/policies')
@UseGuards(AuthGuard)
export class RLSPoliciesController {
  constructor(private readonly rlsPoliciesService: RLSPoliciesService) {}

  @Get()
  async listPolicies(@Param('projectId') projectId: string) {
    return this.rlsPoliciesService.listPolicies(projectId);
  }

  @Get(':tableName/:policyId')
  async getPolicy(
    @Param('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Param('policyId') policyId: string,
  ) {
    return this.rlsPoliciesService.getPolicy(projectId, tableName, policyId);
  }

  @Post()
  async createPolicy(@Param('projectId') projectId: string, @Body() dto: CreateRLSPolicyDto) {
    return this.rlsPoliciesService.createPolicy(projectId, dto);
  }

  @Patch(':tableName/:policyId')
  async updatePolicy(
    @Param('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Param('policyId') policyId: string,
    @Body() dto: UpdateRLSPolicyDto,
  ) {
    return this.rlsPoliciesService.updatePolicy(projectId, tableName, policyId, dto);
  }

  @Delete(':tableName/:policyId')
  async deletePolicy(
    @Param('projectId') projectId: string,
    @Param('tableName') tableName: string,
    @Param('policyId') policyId: string,
  ) {
    return this.rlsPoliciesService.deletePolicy(projectId, tableName, policyId);
  }
}

