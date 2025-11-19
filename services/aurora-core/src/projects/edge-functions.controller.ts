import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { EdgeFunctionsService } from './edge-functions.service';
import { CreateEdgeFunctionDto } from './dto/create-edge-function.dto';
import { UpdateEdgeFunctionDto } from './dto/update-edge-function.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('projects/:projectId/functions')
@UseGuards(AuthGuard)
export class EdgeFunctionsController {
  constructor(private readonly edgeFunctionsService: EdgeFunctionsService) {}

  @Get()
  async listFunctions(@Param('projectId') projectId: string) {
    return this.edgeFunctionsService.listFunctions(projectId);
  }

  @Get(':name')
  async getFunction(@Param('projectId') projectId: string, @Param('name') name: string) {
    return this.edgeFunctionsService.getFunction(projectId, name);
  }

  @Get(':name/versions')
  async getFunctionVersions(@Param('projectId') projectId: string, @Param('name') name: string) {
    return this.edgeFunctionsService.getFunctionVersions(projectId, name);
  }

  @Post()
  async createFunction(@Param('projectId') projectId: string, @Body() dto: CreateEdgeFunctionDto) {
    return this.edgeFunctionsService.createFunction(projectId, dto);
  }

  @Patch(':name')
  async updateFunction(
    @Param('projectId') projectId: string,
    @Param('name') name: string,
    @Body() dto: UpdateEdgeFunctionDto,
  ) {
    return this.edgeFunctionsService.updateFunction(projectId, name, dto);
  }

  @Post(':name/deploy')
  async deployFunction(@Param('projectId') projectId: string, @Param('name') name: string) {
    return this.edgeFunctionsService.deployFunction(projectId, name);
  }

  @Delete(':name')
  async deleteFunction(@Param('projectId') projectId: string, @Param('name') name: string) {
    return this.edgeFunctionsService.deleteFunction(projectId, name);
  }
}

