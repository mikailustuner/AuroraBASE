import { Injectable, Logger } from '@nestjs/common';
import { KubernetesProvider } from '../providers/kubernetes.provider';

@Injectable()
export class TenancyService {
  private readonly logger = new Logger(TenancyService.name);

  constructor(private readonly kube: KubernetesProvider) {}

  async createNamespace(slug: string) {
    await this.kube.ensureNamespace(slug);
    this.logger.log(`Namespace prepared for ${slug}`);
  }
}