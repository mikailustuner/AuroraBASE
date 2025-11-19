import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn } from 'child_process';

@Injectable()
export class HelmProvider {
  private readonly logger = new Logger(HelmProvider.name);
  private readonly kubeconfig?: string;

  constructor(private readonly config: ConfigService) {
    this.kubeconfig = config.get<string>('kubernetes.kubeconfig');
  }

  installOrUpgrade(release: string, chart: string, namespace: string, values?: Record<string, any>) {
    const args = ['upgrade', '--install', release, chart, '--namespace', namespace, '--create-namespace'];
    if (values) {
      args.push('--values', '-');
    }
    const env = { ...process.env };
    if (this.kubeconfig) {
      env.KUBECONFIG = this.kubeconfig;
    }
    this.logger.log(`helm ${args.join(' ')}`);
    return new Promise<void>((resolve, reject) => {
      const child = spawn('helm', args, { env, stdio: values ? ['pipe', 'inherit', 'inherit'] : 'inherit' });
      if (values) {
        child.stdin?.write(JSON.stringify(values));
        child.stdin?.end();
      }
      child.on('exit', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`helm exited with code ${code}`));
        }
      });
    });
  }
}