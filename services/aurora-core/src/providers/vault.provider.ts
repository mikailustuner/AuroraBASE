import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as vault from 'node-vault';

@Injectable()
export class VaultProvider {
  private readonly logger = new Logger(VaultProvider.name);
  private readonly client;

  constructor(private readonly config: ConfigService) {
    this.client = vault({
      endpoint: config.get<string>('vault.address'),
      token: config.get<string>('vault.token'),
    });
  }

  async writeSecret(path: string, data: Record<string, any>) {
    this.logger.log(`Writing Vault secret ${path}`);
    await this.client.write(`secret/data/${path}`, { data });
  }
}