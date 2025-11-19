import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ProjectsService } from './projects.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectConfigService } from './project-config.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('projects')
@UseGuards(AuthGuard)
@Throttle({ default: { limit: 10, ttl: 60000 } })
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly configService: ProjectConfigService,
  ) {}

  @Post()
  create(@Body() dto: CreateProjectDto) {
    return this.projectsService.create(dto);
  }

  @Get()
  findAll(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : undefined;
    const offsetNum = offset ? parseInt(offset, 10) : undefined;
    return this.projectsService.findAll(limitNum, offsetNum);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.projectsService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.projectsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.projectsService.remove(id);
  }

  @Get(':id/config')
  config(@Param('id') id: string) {
    return this.configService.build(id);
  }

  @Get(':id/database')
  async getProjectDatabase(@Param('id') id: string) {
    const project = await this.projectsService.findOne(id);
    const dbInstance = await this.projectsService.getProjectDatabaseInstance(id);
    
    return {
      id: dbInstance.id,
      name: dbInstance.name,
      host: dbInstance.host,
      port: dbInstance.port,
      user: dbInstance.user,
      password: dbInstance.password,
      projectId: project.id,
    };
  }
}
