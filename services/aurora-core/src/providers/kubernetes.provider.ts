import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppsV1Api, CoreV1Api, KubeConfig, NetworkingV1Api } from '@kubernetes/client-node';
import { existsSync, readFileSync } from 'fs';

@Injectable()
export class KubernetesProvider {
  private readonly logger = new Logger(KubernetesProvider.name);
  private readonly kubeConfig: KubeConfig;
  private readonly core: CoreV1Api;
  private readonly apps: AppsV1Api;
  private readonly networking: NetworkingV1Api;

  constructor(private readonly config: ConfigService) {
    this.kubeConfig = new KubeConfig();
    const kubeconfigPath = config.get<string>('kubernetes.kubeconfig');
    if (kubeconfigPath && existsSync(kubeconfigPath)) {
      this.kubeConfig.loadFromFile(kubeconfigPath);
    } else {
      this.kubeConfig.loadFromDefault();
    }
    this.core = this.kubeConfig.makeApiClient(CoreV1Api);
    this.apps = this.kubeConfig.makeApiClient(AppsV1Api);
    this.networking = this.kubeConfig.makeApiClient(NetworkingV1Api);
  }

  async ensureNamespace(name: string) {
    this.logger.log(`Ensuring namespace ${name}`);
    try {
      await this.core.readNamespace(name);
    } catch {
      await this.core.createNamespace({
        metadata: { name, labels: { 'aurora.dev/managed': 'true' } },
      });
    }
  }

  async deleteNamespace(name: string) {
    this.logger.log(`Deleting namespace ${name}`);
    await this.core.deleteNamespace(name);
  }

  async applySecret(namespace: string, name: string, data: Record<string, string>) {
    this.logger.log(`Applying secret ${namespace}/${name}`);
    const encoded = Object.entries(data).reduce<Record<string, string>>((acc, [k, v]) => {
      acc[k] = Buffer.from(v).toString('base64');
      return acc;
    }, {});

    const body = {
      metadata: { name },
      data: encoded,
    } as any;

    try {
      await this.core.readNamespacedSecret(name, namespace);
      await this.core.replaceNamespacedSecret(name, namespace, body);
    } catch {
      await this.core.createNamespacedSecret(namespace, body);
    }
  }

  async applyConfigMap(namespace: string, name: string, data: Record<string, string>) {
    const body = { metadata: { name }, data } as any;
    try {
      await this.core.readNamespacedConfigMap(name, namespace);
      await this.core.replaceNamespacedConfigMap(name, namespace, body);
    } catch {
      await this.core.createNamespacedConfigMap(namespace, body);
    }
  }
}