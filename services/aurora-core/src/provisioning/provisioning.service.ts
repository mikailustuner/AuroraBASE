import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { QueueService } from '../common/queue/queue.service';

type Project = {
  id: string;
  slug: string;
};

@Injectable()
export class ProvisioningService {
  private readonly logger = new Logger(ProvisioningService.name);

  constructor(private readonly queue: QueueService) {}

  async enqueueFullProvision(project: Project) {
    this.logger.log(`Enqueuing provisioning job for project ${project.slug}`);
    await this.queue.addProvisioningJob({
      projectId: project.id,
      projectSlug: project.slug,
    });
  }

  async enqueueDestroy(projectSlug: string) {
    this.logger.log(`Enqueuing destroy job for project ${projectSlug}`);
    await this.queue.addDestroyJob({
      projectSlug,
    });
  }
}